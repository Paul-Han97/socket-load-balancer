# socket-load-balancer

Nginx reverse proxy와 load balancing 환경에서 `Socket.IO` 기반 채팅 이벤트가 여러 NestJS 인스턴스에 걸쳐 동작하는지 확인하기 위한 예제 프로젝트입니다.

이 프로젝트는 다음 구성을 전제로 합니다.

- Nginx가 클라이언트 요청을 여러 backend 인스턴스로 분산
- NestJS 앱을 `3000`, `3001`, `3002` 포트로 각각 실행
- Redis adapter를 사용해 인스턴스 간 Socket.IO 이벤트를 공유
- WebSocket 전송만 사용하도록 `transports: ['websocket']` 설정

## Architecture

```text
Client
  -> Nginx :80
  -> upstream backend
     -> NestJS :3000
     -> NestJS :3001
     -> NestJS :3002
  -> Redis
```

## Nginx 설정 예시

아래 내용처럼 Nginx upstream을 구성해 여러 애플리케이션 인스턴스로 요청을 분산할 수 있습니다.

```conf
upstream backend {
    server localhost:3000;
    server localhost:3001;
    server localhost:3002;
}

server {
    listen       80;
    server_name  _;

    location / {
      proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      proxy_set_header Host $host;

      proxy_pass http://backend;

      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection "upgrade";
    }
}
```

## Socket 이벤트

Gateway는 `/chats` namespace를 사용합니다.

- client -> server: `join`
- client -> server: `leave`
- client -> server: `send`
- server -> room: `sent`
- server -> client: `join_response`
- server -> client: `leave_response`
- server -> client: `send_response`

`send` 이벤트 payload 예시:

```json
{
  "id": "room-1",
  "message": "hello"
}
```

## 핵심 구현

- [src/chat/chat.gateway.ts](./src/chat/chat.gateway.ts)
  채팅 이벤트 처리
- [src/adapter/redis.adapter.ts](./src/adapter/redis.adapter.ts)
  Redis 기반 Socket.IO adapter 연결
- [src/main.ts](./src/main.ts)
  앱 부팅 시 Redis adapter 등록
- [ecosystem.config.js](./ecosystem.config.js)
  PM2로 3개 인스턴스 실행

## 실행 방법

### 1. 의존성 설치

```bash
npm install
```

### 2. Redis 실행

```bash
docker compose up -d
```

기본 설정은 `localhost:6379`를 사용합니다.

### 3. 애플리케이션 빌드

```bash
npm run build
```

### 4. PM2로 여러 인스턴스 실행

```bash
npm run start:pm2
```

재시작:

```bash
npm run restart:pm2
```

`ecosystem.config.js` 기준으로 다음 인스턴스가 실행됩니다.

- `socket-load-balancer-3000`
- `socket-load-balancer-3001`
- `socket-load-balancer-3002`

### 5. Nginx 적용

위의 Nginx 설정을 서버 설정 파일에 반영한 뒤 Nginx를 reload 하면 됩니다.

## 로컬 단일 실행

PM2 대신 단일 인스턴스로 확인하려면:

```bash
npm run start
```

기본 포트는 `3000`이며, `APP_PORT` 환경변수로 변경할 수 있습니다.

예시:

```bash
APP_PORT=3001 npm run start
```

## 왜 Redis adapter가 필요한가

로드밸런싱 환경에서는 클라이언트가 매번 다른 NestJS 인스턴스에 연결될 수 있습니다. 이때 한 인스턴스에서 발생한 room 이벤트를 다른 인스턴스에 연결된 소켓들에게도 전달하려면 인스턴스 간 이벤트 공유가 필요합니다.

이 프로젝트는 `@socket.io/redis-adapter`를 사용해 그 문제를 처리합니다.

## 테스트

단위 테스트 실행:

```bash
npm run test
```

`ChatGateway` 테스트만 실행:

```bash
npm test -- chat.gateway.spec.ts
```

## 참고

- 현재 Gateway는 `transports: ['websocket']`로 설정되어 있습니다.
- Redis 주소는 [src/adapter/redis.adapter.ts](./src/adapter/redis.adapter.ts)에서 `redis://localhost:6379`로 고정되어 있습니다.
- `APP_PORT`는 [src/main.ts](./src/main.ts)와 [src/chat/chat.gateway.ts](./src/chat/chat.gateway.ts)에서 사용합니다.
