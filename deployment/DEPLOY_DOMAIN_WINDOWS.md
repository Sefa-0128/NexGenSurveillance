# Connect Domain To Backend (Windows Server + IIS)

1. DNS records
- Create A record: nexgenservillancegh.tech -> YOUR_SERVER_IP
- Create A record: www -> YOUR_SERVER_IP

2. Install software on Windows Server
- Install Node.js LTS
- Install IIS
- Install IIS URL Rewrite module
- Enable IIS ARR proxy:
  - Open IIS Manager
  - Click server node -> Application Request Routing Cache
  - Open "Server Proxy Settings"
  - Enable proxy

3. Deploy project
- Copy project to: C:\inetpub\wwwroot\nexgen
- Open PowerShell in that folder:
  - npm install --production

4. Configure backend process (PM2)
- npm i -g pm2
- Edit deployment\ecosystem.windows.config.cjs and set DB_PASSWORD
- pm2 start deployment\ecosystem.windows.config.cjs
- pm2 save

5. Configure IIS reverse proxy
- Create site in IIS:
  - Site name: nexgenservillancegh
  - Physical path: C:\inetpub\wwwroot\nexgen
  - Bindings: http 80 for nexgenservillancegh.tech and www.nexgenservillancegh.tech
- Copy deployment\windows\iis\web.config to C:\inetpub\wwwroot\nexgen\web.config
- Recycle IIS site

6. Add HTTPS certificate
- In IIS -> Server Certificates import or request cert for both domains
- Add https:443 binding for both hostnames

7. Verify
- Open:
  - https://nexgenservillancegh.tech/health
  - https://nexgenservillancegh.tech/api/health
- Expected response: {"ok":true}

If /health works but login still fails, restart both services:
- pm2 restart nexgen-backend
- iisreset
