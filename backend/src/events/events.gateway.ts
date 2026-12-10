import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) return callback(null, true);
      if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(EventsGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  afterInit(server: Server) {
    this.logger.log('🌌 Centralized Real-Time WebSockets Engine (Socket.IO) Initialized');
  }

  async handleConnection(client: Socket) {
    try {
      // Everyone joins public room for public catalog, content, and slot updates
      client.join('public');

      const token =
        client.handshake.auth?.token ||
        (client.handshake.query?.token as string) ||
        client.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (token) {
        this.authenticateClient(client, token);
      } else {
        this.logger.debug(`Anonymous client joined public room: ${client.id}`);
      }
    } catch (err: any) {
      this.logger.warn(`WS connection warning for ${client.id}: ${err.message}`);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`WS client disconnected: ${client.id}`);
  }

  @SubscribeMessage('authenticate')
  handleAuthenticate(@ConnectedSocket() client: Socket, @MessageBody() data: { token?: string }) {
    if (!data?.token) {
      return { success: false, message: 'No token provided' };
    }
    return this.authenticateClient(client, data.token);
  }

  @SubscribeMessage('deauthenticate')
  handleDeauthenticate(@ConnectedSocket() client: Socket) {
    if (client.data?.user?.sub) {
      client.leave(`user:${client.data.user.sub}`);
    }
    client.leave('admin');
    delete client.data.user;
    return { success: true };
  }

  @SubscribeMessage('ping')
  handlePing() {
    return { pong: Date.now() };
  }

  private authenticateClient(client: Socket, token: string) {
    try {
      const payload = this.jwtService.verify(token);
      if (payload?.sub) {
        client.data.user = payload;
        const userRoom = `user:${payload.sub}`;
        client.join(userRoom);

        if (payload.role === 'ADMIN' || payload.role === 'SUPERADMIN') {
          client.join('admin');
          this.logger.log(
            `🔐 Admin WS authorized: ${client.id} (user: ${payload.sub}, role: ${payload.role})`
          );
        } else {
          this.logger.log(
            `👤 Customer WS authorized: ${client.id} (user: ${payload.sub})`
          );
        }

        return {
          success: true,
          userId: payload.sub,
          role: payload.role,
        };
      }
    } catch (jwtErr: any) {
      this.logger.debug(`Invalid WS auth token from ${client.id}: ${jwtErr.message}`);
      return { success: false, message: 'Invalid or expired token' };
    }
    return { success: false, message: 'Verification failed' };
  }
}

