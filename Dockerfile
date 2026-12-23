FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y git g++ make pkg-config libssl-dev libminizip-dev zlib1g-dev zip unzip openssl ca-certificates \
 && git clone --depth 1 https://github.com/zhlynn/zsign /tmp/z && make -C /tmp/z/build/linux && cp /tmp/z/bin/zsign /usr/local/bin/
WORKDIR /app
COPY package.json .
RUN npm install --omit=dev
COPY . .
CMD ["node","server.js"]
