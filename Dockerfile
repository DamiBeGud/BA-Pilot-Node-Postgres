FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN ["npm", "ci"]
COPY . .
RUN ["sh", "-c", "test \"$(id -u node)\" = 1000 && test \"$(id -g node)\" = 1000"]
USER 1000:1000
EXPOSE 3216
CMD ["sh", "-ec", "timeout 60 npm run migrate; exec npm start"]
