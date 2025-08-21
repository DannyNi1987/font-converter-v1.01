# 部署指南

## 本地部署

### 开发环境
```bash
# 1. 下载依赖库
mkdir libs
# 将必要的库文件放入 libs/ 目录

# 2. 启动开发服务器
./start.sh
# 或
python3 -m http.server 8000
```

### 生产环境
```bash
# 使用 Nginx
sudo apt-get install nginx
sudo cp -r . /var/www/font-converter/
sudo nginx -t
sudo systemctl restart nginx

# 使用 Apache
sudo apt-get install apache2
sudo cp -r . /var/www/html/font-converter/
sudo systemctl restart apache2
```

## 云平台部署

### GitHub Pages
1. 创建 GitHub 仓库
2. 上传项目文件
3. 在仓库设置中启用 GitHub Pages
4. 选择分支和目录
5. 访问生成的 URL

### Netlify
1. 注册 Netlify 账户
2. 连接 GitHub 仓库
3. 设置构建命令（可选）
4. 设置发布目录为根目录
5. 部署完成

### Vercel
1. 注册 Vercel 账户
2. 导入 GitHub 仓库
3. 配置项目设置
4. 自动部署

### Surge.sh
```bash
# 安装 Surge
npm install -g surge

# 部署
surge
```

## Docker 部署

### Dockerfile
```dockerfile
FROM nginx:alpine

# 复制项目文件
COPY . /usr/share/nginx/html/

# 复制 Nginx 配置
COPY nginx.conf /etc/nginx/nginx.conf

# 暴露端口
EXPOSE 80

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
```

### nginx.conf
```nginx
events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;
    
    server {
        listen 80;
        server_name localhost;
        root /usr/share/nginx/html;
        index index.html;
        
        # 启用 gzip 压缩
        gzip on;
        gzip_types text/css application/javascript application/json;
        
        # 缓存静态资源
        location ~* \.(css|js|svg|png|jpg|jpeg|gif|ico)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
        
        # 处理单页应用路由
        location / {
            try_files $uri $uri/ /index.html;
        }
    }
}
```

### 构建和运行
```bash
# 构建镜像
docker build -t font-converter .

# 运行容器
docker run -d -p 80:80 font-converter
```

## CDN 部署

### 使用 CDN 加速
1. 将静态资源上传到 CDN
2. 修改 HTML 中的资源路径
3. 配置缓存策略

### 示例配置
```html
<!-- 使用 CDN 加载库文件 -->
<script src="https://cdn.example.com/libs/fonteditor-core.min.js"></script>
<script src="https://cdn.example.com/libs/jszip.min.js"></script>
```

## 环境配置

### 开发环境
- 本地文件服务器
- 调试模式启用
- 详细日志输出

### 生产环境
- HTTPS 强制
- 缓存优化
- 压缩启用
- 错误页面配置

### 安全配置
```nginx
# 安全头设置
add_header X-Frame-Options "SAMEORIGIN";
add_header X-Content-Type-Options "nosniff";
add_header X-XSS-Protection "1; mode=block";
add_header Referrer-Policy "strict-origin-when-cross-origin";
```

## 监控和维护

### 性能监控
- 页面加载时间
- 文件转换成功率
- 用户访问统计

### 日志管理
```bash
# 查看访问日志
tail -f /var/log/nginx/access.log

# 查看错误日志
tail -f /var/log/nginx/error.log
```

### 备份策略
- 定期备份配置文件
- 备份用户上传的字体文件（如果需要）
- 数据库备份（如果有）

## 故障排除

### 常见部署问题

**Q: 页面无法访问？**
A: 检查服务器配置、防火墙设置、端口开放

**Q: 静态资源加载失败？**
A: 检查文件路径、权限设置、MIME 类型配置

**Q: HTTPS 证书问题？**
A: 确保证书有效、配置正确、强制 HTTPS

**Q: 性能问题？**
A: 启用 gzip 压缩、配置缓存、优化图片

### 调试步骤
1. 检查服务器状态
2. 查看错误日志
3. 测试网络连接
4. 验证文件权限
5. 检查浏览器控制台

## 最佳实践

### 性能优化
- 启用 gzip 压缩
- 配置浏览器缓存
- 使用 CDN 加速
- 优化图片和字体文件

### 安全加固
- 启用 HTTPS
- 配置安全头
- 限制文件上传大小
- 定期更新依赖

### 可用性保障
- 配置错误页面
- 设置健康检查
- 监控服务状态
- 准备回滚方案

---

**注意**: 部署前请确保所有依赖库文件已正确配置，并测试所有功能正常工作。

