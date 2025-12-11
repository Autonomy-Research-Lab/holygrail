FROM node:18-alpine
WORKDIR /app
COPY . /app
RUN npm install --production
CMD ["node", "examples/simple-express/app.js"]
