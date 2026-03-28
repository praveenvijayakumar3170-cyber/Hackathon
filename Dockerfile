# Use the minimal and incredibly fast official Nginx Alpine image
FROM nginx:alpine

# Copy all static application files from the current directory into the Nginx web root
COPY index.html style.css app.js /usr/share/nginx/html/

# Expose port 8080 since Google Cloud Run expects containers to listen on this port
EXPOSE 8080

# Tell Nginx to listen on port 8080 instead of the default 80
RUN sed -i 's/listen  *80;/listen 8080;/g' /etc/nginx/conf.d/default.conf

# Start Nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]
