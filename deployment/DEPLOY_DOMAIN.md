# Connect Domain To Backend (Ubuntu + Nginx)

1. Point DNS A records:
   - nexgenservillancegh.tech -> YOUR_SERVER_IP
   - www -> YOUR_SERVER_IP

2. Install dependencies:
   - sudo apt update
   - sudo apt install -y nginx
   - sudo npm i -g pm2

3. Upload project to server path:
   - /var/www/nexgen

4. Install backend packages:
   - cd /var/www/nexgen
   - npm install --production

5. Start backend with PM2:
   - pm2 start deployment/ecosystem.config.cjs
   - pm2 save
   - pm2 startup

6. Enable Nginx site:
   - sudo cp deployment/nexgenservillancegh.tech.conf /etc/nginx/sites-available/nexgenservillancegh.tech.conf
   - sudo ln -s /etc/nginx/sites-available/nexgenservillancegh.tech.conf /etc/nginx/sites-enabled/
   - sudo nginx -t
   - sudo systemctl reload nginx

7. Enable HTTPS:
   - sudo apt install -y certbot python3-certbot-nginx
   - sudo certbot --nginx -d nexgenservillancegh.tech -d www.nexgenservillancegh.tech

8. Test:
   - curl https://nexgenservillancegh.tech/health
   - curl https://nexgenservillancegh.tech/api/health

Expected response: {"ok":true}
