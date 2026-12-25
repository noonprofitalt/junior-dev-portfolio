import { ApplicationForm } from '../types';

/**
 * MOCK BACKEND SERVICE
 * 
 * In a real production Next.js/Node.js app, this would be an API route
 * (e.g., pages/api/submit.ts) that connects to a database (MongoDB/Postgres).
 */

export const submitApplicationToBackend = async (data: ApplicationForm): Promise<{ success: boolean; message: string }> => {
  return new Promise((resolve) => {
    
    // Simulate network latency (1.5 seconds)
    setTimeout(() => {
      
      // LOGIC: Here is where you would send the data to your server
      // Example: 
      // await fetch('https://api.suharaagency.com/applications', { method: 'POST', body: JSON.stringify(data) });
      
      console.group("🚀 BACKEND RECIEVED DATA");
      console.log("Endpoint: POST /api/v1/applications");
      console.log("Payload:", JSON.stringify(data, null, 2));
      console.groupEnd();

      // Return success response
      resolve({
        success: true,
        message: "Application received successfully"
      });
      
    }, 1500);
  });
};