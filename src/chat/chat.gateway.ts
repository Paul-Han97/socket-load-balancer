import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  namespace: 'chats',
  transports: ['websocket'],
})
export class ChatGateway {
  private readonly logger = new Logger(ChatGateway.name);
  private APP_PORT: number;

  constructor(private readonly configService: ConfigService) {
    this.APP_PORT = configService.getOrThrow('APP_PORT');
  }

  @WebSocketServer()
  private readonly server!: Server;

  @SubscribeMessage('send')
  async sendMessage(
    @MessageBody() data: { id: string; message: string },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    this.logger.log(`start sendMessage() ${this.APP_PORT}`);

    const { id, message } = data;

    this.logger.log(`roomId: ${id}`);
    this.logger.log(`message: ${message}`);

    this.server.to(id).emit('sent', message);

    const response = {
      message: '성공적으로 메세지를 전송 했습니다.',
      data,
    };

    client.emit('send_response', response);
  }

  @SubscribeMessage('join')
  async joinRoom(
    @MessageBody() data: { id: string },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    this.logger.log(`start joinRoom() ${this.APP_PORT}`);

    const { id } = data;

    this.logger.log(`roomId: ${id}`);

    await client.join(id);

    const response = {
      message: '성공적으로 방에 입장 했습니다.',
      data,
    };

    client.emit('join_response', response);
  }

  @SubscribeMessage('leave')
  async leaveRoom(
    @MessageBody() data: { id: string },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    this.logger.log(`start leaveRoom() ${this.APP_PORT}`);

    const { id } = data;

    this.logger.log(`roomId: ${id}`);

    await client.leave(id);

    const response = {
      message: '성공적으로 방에서 나갔습니다.',
      data,
    };

    client.emit('leave_response', response);
  }
}
