import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatGateway } from './chat.gateway';

describe('ChatGateway', () => {
  let gateway: ChatGateway;
  let configService: { getOrThrow: jest.Mock };
  let client: {
    emit: jest.Mock;
    join: jest.Mock;
    leave: jest.Mock;
  };
  let server: {
    to: jest.Mock;
  };
  let roomEmitter: {
    emit: jest.Mock;
  };

  beforeEach(async () => {
    configService = {
      getOrThrow: jest.fn().mockReturnValue(3000),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatGateway,
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    gateway = module.get<ChatGateway>(ChatGateway);

    client = {
      emit: jest.fn(),
      join: jest.fn().mockResolvedValue(undefined),
      leave: jest.fn().mockResolvedValue(undefined),
    };

    roomEmitter = {
      emit: jest.fn(),
    };

    server = {
      to: jest.fn().mockReturnValue(roomEmitter),
    };

    Object.defineProperty(gateway, 'server', {
      value: server,
      configurable: true,
    });
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
    expect(configService.getOrThrow).toHaveBeenCalledWith('APP_PORT');
  });

  describe('sendMessage', () => {
    it('should emit sent event to the target room and notify the sender', async () => {
      const data = {
        id: 'room-1',
        message: 'hello',
      };

      await gateway.sendMessage(data, client as any);

      expect(server.to).toHaveBeenCalledWith('room-1');
      expect(roomEmitter.emit).toHaveBeenCalledWith('sent', 'hello');
      expect(client.emit).toHaveBeenCalledWith('send_response', {
        message: '성공적으로 메세지를 전송 했습니다.',
        data,
      });
    });
  });

  describe('joinRoom', () => {
    it('should join the requested room and notify the client', async () => {
      const data = {
        id: 'room-1',
      };

      await gateway.joinRoom(data, client as any);

      expect(client.join).toHaveBeenCalledWith('room-1');
      expect(client.emit).toHaveBeenCalledWith('join_response', {
        message: '성공적으로 방에 입장 했습니다.',
        data,
      });
    });
  });

  describe('leaveRoom', () => {
    it('should leave the requested room and notify the client', async () => {
      const data = {
        id: 'room-1',
      };

      await gateway.leaveRoom(data, client as any);

      expect(client.leave).toHaveBeenCalledWith('room-1');
      expect(client.emit).toHaveBeenCalledWith('leave_response', {
        message: '성공적으로 방에서 나갔습니다.',
        data,
      });
    });
  });
});
