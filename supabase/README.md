# Server side

`functions/admin-users/index.ts` is the account-management function deployed to the cloud project (version 4). It reads its keys from the function's own secret settings; no key is stored here.

Actions: create, import, setrole, list, reset, status, link (Super admin or school admin, school-limited), and backup, download, restore, verify (Super admin only; verify is a dry run that writes nothing).
