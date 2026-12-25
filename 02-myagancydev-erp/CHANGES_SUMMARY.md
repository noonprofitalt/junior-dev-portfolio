# MYAgancyDev ERP — Rebrand Summary

## Completed Changes

### Configuration & Metadata
| File | Change |
|------|--------|
| `package.json` | `globalworkforce-erp` → `myagancydev-erp` |
| `package-lock.json` | `globalworkforce-erp` → `myagancydev-erp` (×2) |
| `wrangler.toml` | `globalworkforce-erp` → `myagancydev-erp` |
| `metadata.json` | `GlobalWorkforce ERP` → `MYAgancyDev ERP` |
| `public/manifest.json` | name + short_name updated |
| `.env` | `caditare_erp` → `myagancydev_erp` (DATABASE_URL) |
| `.env.example` | Header + VITE_SITE_NAME updated |

### HTML & UI
| File | Change |
|------|--------|
| `index.html` | Title, meta, OG, Twitter, PWA tags |
| `components/Login.tsx` | Default app name fallback |
| `README.md` | Title + folder reference |

### Services (localStorage Keys)
| File | Old Key(s) | New Key(s) |
|------|-----------|------------|
| `authService.ts` | `globalworkforce_local_user`, `_auth_user` | `myagancydev_local_user`, `_auth_user` |
| `utils/authToken.ts` | `globalworkforce_auth_token` | `myagancydev_auth_token` |
| `geminiService.ts` | `globalworkforce_gemini_api_key`, `_model` | `myagancydev_gemini_api_key`, `_model` |
| `countryService.ts` | `globalworkforce_regions` | `myagancydev_regions` |
| `offlineSyncService.ts` | `caditare_offline_mutations`, events | `myagancydev_offline_mutations`, events |
| `candidateService.ts` | `caditare_dash_data/employers/jobs` | `myagancydev_dash_data/employers/jobs` |
| `backupService.ts` | `gw_backup_*`, `gw_auto_backup_*` | `mad_backup_*`, `mad_auto_backup_*` |
| `securityService.ts` | `gw_security_config_cache` | `mad_security_config_cache` |

### Server & AI
| File | Change |
|------|--------|
| `server/database.ts` | `caditare_erp` → `myagancydev_erp` (connection string) |
| `server/middleware/auth.ts` | `admin@caditare.erp` → `admin@myagancydev.erp` (×2) |
| `services/firebase.ts` | `caditare-mock` → `myagancydev-mock` |
| `services/geminiPrompts.ts` | AI persona name updated |

### Tests
| File | Change |
|------|--------|
| `tests/GeminiIntegration.test.ts` | All `globalworkforce_gemini_*` keys (×7) |
| `test/services/geminiService.test.ts` | API key reference |

### Folder Rename
| Old | New |
|-----|-----|
| `caditare-profile-done` | `myagancydev-erp` |
