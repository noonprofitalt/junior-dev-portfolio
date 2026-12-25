import { db, auth, isLocalMode } from './firebase';
import {
    collection, doc, getDocs, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
    query, where, orderBy, limit as firestoreLimit, onSnapshot
} from 'firebase/firestore';
import { ChatChannel, ChatMessage, ChatUser, ChatMessageContext, ChatNotification, ChatAttachment, MessageReaction } from '../types';
import { UserService } from './userService';
import { AuditService } from './auditService';

const CHANNELS_COLLECTION = 'chat_channels';
const MESSAGES_COLLECTION = 'chat_messages';
const NOTIFICATIONS_COLLECTION = 'notifications';
const READS_COLLECTION = 'chat_reads';

interface IChatService {
    getChannels: (currentUserRole?: string) => Promise<ChatChannel[]>;
    getUsers: () => Promise<ChatUser[]>;
    getMessages: (channelId: string, options?: { limit?: number; offset?: number }) => Promise<{ messages: ChatMessage[], hasMore: boolean }>;
    sendMessage: (channelId: string, text: string, senderId: string, senderName: string, context?: ChatMessageContext, attachments?: ChatAttachment[]) => Promise<ChatMessage>;
    systemPost: (channelId: string, text: string, context?: ChatMessageContext) => Promise<ChatMessage>;
    createChannel: (name: string, type: 'public' | 'private', allowedRoles?: string[]) => Promise<ChatChannel>;
    updateChannel: (channelId: string, updates: Partial<ChatChannel>) => Promise<ChatChannel | undefined>;
    deleteChannel: (channelId: string) => Promise<boolean>;
    getDmChannelId: (userId1: string, userId2?: string) => string;
    getChannelDisplay: (channelId: string, users: ChatUser[], currentUserId?: string) => { name: string; avatar?: string; isUser: boolean; status?: string };
    getNotifications: () => Promise<ChatNotification[]>;
    markNotificationRead: (id: string) => Promise<void>;
    markAllNotificationsRead: () => Promise<void>;
    markChannelAsRead: (channelId: string) => void;
    addReaction: (channelId: string, messageId: string, emoji: string) => Promise<void>;
    removeReaction: (channelId: string, messageId: string, emoji: string) => Promise<void>;
    on: (event: string, callback: Function) => void;
    off: (event: string, callback: Function) => void;
    emit: (event: string, data?: any) => void;
    isConnected: () => boolean;
    startTyping: (channelId: string) => void;
    stopTyping: (channelId: string) => void;
    joinChannel: (channelId: string) => void;
    leaveChannel: (channelId: string) => void;
    subscribeToMessages: (channelId: string, callback: (payload: any) => void) => () => void;
    initialize: () => void;
}

// Event emitters
const eventListeners: Map<string, Set<Function>> = new Map();

// Helper to map Firestore doc to ChatMessage
const mapRowToMessage = (row: any): ChatMessage => ({
    id: row.id,
    channelId: row.channel_id,
    text: row.text,
    senderId: row.sender_id,
    senderName: row.sender_name,
    timestamp: row.timestamp,
    attachments: row.attachments || [],
    context: row.context,
    isMe: false,
    isSystem: row.sender_id === 'system' || row.sender_id === '00000000-0000-0000-0000-000000000000',
    reactions: []
});

let isInitialized = false;

export const ChatService: IChatService = {
    initialize: () => {
        if (isInitialized || isLocalMode) return;
        isInitialized = true;

        // Subscribe to new notifications via Firestore onSnapshot
        const q = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where('type', 'in', ['mention', 'reply', 'channel_invite', 'system']),
            where('is_read', '==', false),
            orderBy('created_at', 'desc'),
            firestoreLimit(20)
        );

        onSnapshot(q, (snapshot) => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const n = change.doc.data();
                    const chatNotif: ChatNotification = {
                        id: change.doc.id,
                        userId: n.user_id,
                        channelId: n.metadata?.channelId || '',
                        messageId: n.metadata?.messageId,
                        title: n.title,
                        message: n.message,
                        type: n.type as any,
                        isRead: n.is_read,
                        createdAt: n.created_at
                    };
                    ChatService.emit('notification:new', chatNotif);
                }
            });
        });
    },

    getChannels: async (currentUserRole?: string): Promise<ChatChannel[]> => {
        if (isLocalMode) return [
            { id: 'c1', name: 'General', type: 'public', unreadCount: 0 },
            { id: 'c2', name: 'Announcements', type: 'public', unreadCount: 0 },
        ];

        try {
            const snapshot = await getDocs(collection(db, CHANNELS_COLLECTION));

            let channels: ChatChannel[] = snapshot.docs.map(d => {
                const c = d.data();
                return {
                    id: d.id,
                    name: c.name,
                    type: c.type || 'public',
                    unreadCount: 0,
                    allowedRoles: c.allowed_roles
                };
            });

            // Seed for dev if empty
            if (channels.length === 0) {
                const seedRows = [
                    { id: 'c1', name: 'General', type: 'public' },
                    { id: 'c2', name: 'Announcements', type: 'public' },
                    { id: 'c3', name: 'Visa Processing', type: 'public' },
                    { id: 'c4', name: 'Management', type: 'private', allowed_roles: ['Admin', 'Manager', 'HR Manager'] },
                ];
                for (const seed of seedRows) {
                    const { id, ...data } = seed;
                    await setDoc(doc(db, CHANNELS_COLLECTION, id), data);
                }
                channels = seedRows.map(c => ({
                    id: c.id,
                    name: c.name,
                    type: c.type as 'public' | 'private',
                    unreadCount: 0,
                    allowedRoles: (c as any).allowed_roles
                }));
            }

            return channels;
        } catch (error) {
            console.error('Error fetching channels:', error);
            return [];
        }
    },

    getUsers: async (): Promise<ChatUser[]> => {
        try {
            const users = await UserService.getUsers();
            return users.map(u => ({
                id: u.id,
                name: u.name,
                avatar: u.avatar,
                role: u.role,
                status: u.status === 'Active' ? 'online' : 'offline'
            }));
        } catch (error) {
            console.error('Failed to fetch system users:', error);
            return [];
        }
    },

    getMessages: async (channelId: string, options: { limit?: number; offset?: number } = {}): Promise<{ messages: ChatMessage[], hasMore: boolean }> => {
        if (isLocalMode) return { messages: [], hasMore: false };
        const { limit: msgLimit = 50 } = options;

        try {
            const q = query(
                collection(db, MESSAGES_COLLECTION),
                where('channel_id', '==', channelId),
                orderBy('timestamp', 'desc'),
                firestoreLimit(msgLimit + 1) // Fetch one extra to check hasMore
            );
            const snapshot = await getDocs(q);

            const hasMore = snapshot.docs.length > msgLimit;
            const docs = hasMore ? snapshot.docs.slice(0, msgLimit) : snapshot.docs;

            const messages: ChatMessage[] = docs
                .map(d => mapRowToMessage({ id: d.id, ...d.data() }))
                .reverse(); // Back to chronological

            return { messages, hasMore };
        } catch (error) {
            console.error('Error fetching messages:', error);
            return { messages: [], hasMore: false };
        }
    },

    sendMessage: async (channelId: string, text: string, senderId: string, senderName: string, context?: ChatMessageContext, attachments?: ChatAttachment[]) => {
        // Ensure channel exists (for DMs)
        const channelSnap = await getDoc(doc(db, CHANNELS_COLLECTION, channelId));
        if (!channelSnap.exists()) {
            await setDoc(doc(db, CHANNELS_COLLECTION, channelId), {
                name: channelId.startsWith('dm-') ? 'Direct Message' : channelId,
                type: channelId.startsWith('dm-') ? 'private' : 'public'
            });
        }

        const newMessageData = {
            channel_id: channelId,
            text,
            sender_id: senderId,
            sender_name: senderName,
            timestamp: new Date().toISOString(),
            attachments: attachments || [],
            context: context || null
        };

        const docRef = await addDoc(collection(db, MESSAGES_COLLECTION), newMessageData);

        const message = mapRowToMessage({ id: docRef.id, ...newMessageData });
        message.isMe = true;

        if (senderId !== 'system' && senderId !== '00000000-0000-0000-0000-000000000000') {
            AuditService.log('TEAM_CHAT_MESSAGE_SENT', {
                channelId,
                messageId: message.id,
                hasAttachments: (attachments && attachments.length > 0)
            }, senderId);
        }

        return message;
    },

    subscribeToMessages: (channelId: string, callback: (payload: any) => void) => {
        ChatService.initialize();

        const q = query(
            collection(db, MESSAGES_COLLECTION),
            where('channel_id', '==', channelId),
            orderBy('timestamp', 'desc'),
            firestoreLimit(1)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const message = mapRowToMessage({ id: change.doc.id, ...change.doc.data() });
                    callback(message);
                }
            });
        });

        return unsubscribe;
    },

    systemPost: async (channelId: string, text: string, context?: ChatMessageContext) => {
        return ChatService.sendMessage(channelId, text, '00000000-0000-0000-0000-000000000000', 'System Engine', context);
    },

    createChannel: async (name: string, type: 'public' | 'private', allowedRoles?: string[]) => {
        const id = `c-${Date.now()}`;
        const data: any = { name, type };
        if (allowedRoles) data.allowed_roles = allowedRoles;

        await setDoc(doc(db, CHANNELS_COLLECTION, id), data);

        return { id, name, type, unreadCount: 0, allowedRoles };
    },

    updateChannel: async (channelId: string, updates: Partial<ChatChannel>) => {
        try {
            const updateData: any = {};
            if (updates.name) updateData.name = updates.name;
            if (updates.type) updateData.type = updates.type;
            if (updates.allowedRoles) updateData.allowed_roles = updates.allowedRoles;

            await updateDoc(doc(db, CHANNELS_COLLECTION, channelId), updateData);

            const docSnap = await getDoc(doc(db, CHANNELS_COLLECTION, channelId));
            if (!docSnap.exists()) return undefined;
            const c = docSnap.data();
            return { id: docSnap.id, name: c.name, type: c.type, unreadCount: 0, allowedRoles: c.allowed_roles };
        } catch {
            return undefined;
        }
    },

    deleteChannel: async (channelId: string) => {
        try {
            await deleteDoc(doc(db, CHANNELS_COLLECTION, channelId));
            return true;
        } catch {
            return false;
        }
    },

    getDmChannelId: (userId1: string, userId2?: string) => {
        if (!userId2) return `dm-${userId1}`;
        const ids = [userId1, userId2].sort();
        return `dm-${ids[0]}-${ids[1]}`;
    },

    getChannelDisplay: (channelId: string, users: ChatUser[], currentUserId?: string) => {
        if (channelId.startsWith('dm-')) {
            const userIds = channelId.replace('dm-', '').split('-');
            const otherUserId = userIds.find(id => id !== currentUserId) || userIds[0];
            const user = users.find(u => u.id === otherUserId);
            return {
                name: user?.name || 'Direct Message',
                avatar: user?.avatar,
                isUser: true,
                status: user?.status
            };
        }
        return { name: channelId, isUser: false };
    },

    getNotifications: async (): Promise<ChatNotification[]> => {
        if (isLocalMode) return [];
        ChatService.initialize();

        try {
            const q = query(
                collection(db, NOTIFICATIONS_COLLECTION),
                where('type', 'in', ['mention', 'reply', 'channel_invite', 'system']),
                where('is_read', '==', false),
                orderBy('created_at', 'desc')
            );
            const snapshot = await getDocs(q);

            return snapshot.docs.map(d => {
                const n = d.data();
                return {
                    id: d.id,
                    userId: n.user_id,
                    channelId: n.metadata?.channelId || '',
                    messageId: n.metadata?.messageId,
                    title: n.title,
                    message: n.message,
                    type: n.type as any,
                    isRead: n.is_read,
                    createdAt: n.created_at
                };
            });
        } catch {
            return [];
        }
    },

    markNotificationRead: async (id: string) => {
        if (isLocalMode) return;
        await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, id), { is_read: true });
    },

    markAllNotificationsRead: async () => {
        if (isLocalMode) return;
        const user = auth.currentUser;
        if (!user) return;

        try {
            const q = query(
                collection(db, NOTIFICATIONS_COLLECTION),
                where('user_id', '==', user.uid),
                where('type', 'in', ['mention', 'reply', 'channel_invite', 'system']),
                where('is_read', '==', false)
            );
            const snapshot = await getDocs(q);
            await Promise.all(snapshot.docs.map(d =>
                updateDoc(doc(db, NOTIFICATIONS_COLLECTION, d.id), { is_read: true })
            ));
        } catch (e) {
            console.error('Error marking all notifications read:', e);
        }
    },

    markChannelAsRead: async (channelId: string) => {
        if (isLocalMode) return;
        const user = auth.currentUser;
        if (!user) return;

        try {
            const readId = `${user.uid}_${channelId}`;
            await setDoc(doc(db, READS_COLLECTION, readId), {
                channel_id: channelId,
                user_id: user.uid,
                last_read_at: new Date().toISOString()
            }, { merge: true });
        } catch (e) {
            console.error('Error marking channel as read:', e);
        }
    },

    addReaction: async () => { },
    removeReaction: async () => { },

    on: (event, callback) => {
        if (!eventListeners.has(event)) eventListeners.set(event, new Set());
        eventListeners.get(event)!.add(callback);
    },
    off: (event, callback) => {
        eventListeners.get(event)?.delete(callback);
    },
    emit: (event, data) => {
        eventListeners.get(event)?.forEach(cb => cb(data));
    },

    isConnected: () => !isLocalMode,
    startTyping: () => { },
    stopTyping: () => { },
    joinChannel: () => { },
    leaveChannel: () => { }
};

export default ChatService;
