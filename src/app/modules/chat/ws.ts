import { FileUploadService } from '../../theme/services';
import { eachObject } from '../../theme/utils';
import { COMMAND_AUTH, COMMAND_HEARTBEAT, COMMAND_MESSAGE_PING, IRequest, NOTIFY_PONG, RequestCallback } from './http';

interface IWsOption {
    prefix?: string;
    separator?: string;
}

enum WsMessageType {
    STRING,
    INT,
    BOOL,
    JSON = 4,
}

type EmptyFunc = () => void;

const HEARTBEAT_INTERVAL_MS = 30000;
const PONG_TIMEOUT_MS = 10000;

export class WsRequest implements IRequest {
    constructor(
        private endpoint: string, 
        private protocols: any,
        private readonly uploadService: FileUploadService
    ) {
        if (this.endpoint.indexOf('ws') === -1) {
            this.endpoint = 'ws://' + this.endpoint;
        }
    }

    private option: IWsOption = {
        prefix: 'wsmg:',
        separator: ';',
    };

    private conn?: WebSocket;
    private heartbeatTimer = 0;
    private pongTimer = 0;
    private maxRetries = 5;
    private retryCount = 0;
    private reconnectTimer = 0;
    private isReady = false;
    private connectListeners: EmptyFunc[] = [];
    private disconnectListeners: EmptyFunc[] = [];
    private nativeMessageListeners: RequestCallback[] = [];

    private messageListeners: {
        [key: string]: RequestCallback[]
    } = {};

    public get state(): number {
        if (!this.conn) {
            return WebSocket.CLOSED;
        }
        return this.conn.readyState;
    }

    public isNumber(obj: any): boolean {
        return !isNaN(obj - 0) && obj !== null && obj !== '' && obj !== false;
    }

    public isString(obj: any): boolean {
        return typeof obj === 'string';
    }

    public isBoolean(obj: any) {
        return typeof obj === 'boolean' ||
            (typeof obj === 'object' && typeof obj.valueOf() === 'boolean');
    }

    public isJSON(obj: any) {
        return typeof obj === 'object';
    }

    public pack(event: string, data: any) {
        let m = '';
        let t = WsMessageType.STRING;
        if (this.isNumber(data)) {
            t = WsMessageType.INT;
            m = data.toString();
        }
        else if (this.isBoolean(data)) {
            t = WsMessageType.BOOL;
            m = data.toString();
        }
        else if (this.isString(data)) {
            t = WsMessageType.STRING;
            m = data.toString();
        }
        else if (this.isJSON(data)) {
            t = WsMessageType.JSON;
            m = JSON.stringify(data);
        }
        else if (data !== null && typeof(data) !== 'undefined' ) {
            console.log('unsupported type of input argument passed, try to not include this argument to the \'Emit\'');
        }
        return this.option.prefix + [event, Date.now(), t, m].join(this.option.separator);
    }
    public unpack(text: string): {
        event?: string;
        data?: any
    } {
        // wsmg:user;11111111;4;themarshaledstringfromajsonstruct
        if (!text.startsWith(this.option.prefix!)) {
            return {};
        }
        const items: string[] = [];
        let start = this.option.prefix!.length;
        for (let i = 0; i < 3; i++) {
            const next = text.indexOf(this.option.separator!, start);
            if (next < 0) {
                break;
            }
            items.push(text.substring(start, next - 1));
            start = next;
        }
        items.push(text.substring(start));
        switch(parseInt(items[2], 10)) {
            case WsMessageType.INT:
                return {event: items[0], data: parseInt(items[3], 10)};
            case WsMessageType.BOOL:
                return {event: items[0], data: Boolean(items[3])};
            case WsMessageType.STRING:
                return {event: items[0], data: items[3]};
            case WsMessageType.JSON:
                return {event: items[0], data: JSON.parse(items[3])};
            default:
                return {event: items[0]};
        }
    }
    public messageReceivedFromConn(evt: MessageEvent<string>) {
        const message = this.unpack(evt.data);
        if (message.event === NOTIFY_PONG) {
            return;
        }
        if (message.event) {
            this.trigger(message.event, message.data);
            return;
        }
        this.fireNativeMessage(message);
    }
    public onConnect(fn: EmptyFunc) {
        if (this.isReady) {
            fn();
        }
        this.connectListeners.push(fn);
        return this;
    }
    public fireConnect() {
        this.connectListeners.forEach(cb => {
            cb();
        });
    }
    public onDisconnect(fn: EmptyFunc) {
        this.disconnectListeners.push(fn);
        return this;
    }
    public fireDisconnect() {
        this.disconnectListeners.forEach(cb => {
            cb();
        });
    }
    public onMessage(cb: RequestCallback) {
        this.nativeMessageListeners.push(cb);
        return this;
    }
    public fireNativeMessage(websocketMessage: any) {
        this.nativeMessageListeners.forEach(cb => {
            cb(websocketMessage);
        });
        return this;
    }
    public on(event: string|string[], cb: RequestCallback): IRequest {
        eachObject(event, item => {
            if (!item) {
                return;
            }
            if (this.messageListeners[item] == null || this.messageListeners[item] === undefined) {
                this.messageListeners[item] = [];
            }
            this.messageListeners[item].push(cb);
        });
        return this;
    }

    public off(event: string|string[]): IRequest {
        eachObject(event, item => {
            if (!event) {
                return;
            }
            if (!Object.hasOwn(this.messageListeners, item)) {
                return;
            }
            this.messageListeners[item] = [];
        });
        return this;
    }

    public trigger(event: string, message?: any) {
        const listeners = this.messageListeners[event];
        if (!listeners) {
            return;
        }
        listeners.forEach(cb => {
            cb(message);
        });
    }
    public open(cb?: () => void): IRequest {
        const state = this.state;
        if (state !== WebSocket.OPEN && state !== WebSocket.CONNECTING) {
            if (this.protocols && this.protocols.length > 0) {
                this.conn = new WebSocket(this.endpoint, this.protocols);
            }
            else {
                this.conn = new WebSocket(this.endpoint);
            }
            this.conn.onopen = () => {
                this.fireConnect();
                this.isReady = true;
                this.startHeartbeat();
                return null;
            };
            this.conn.onclose = () => {
                this.stopHeartbeat();
                this.fireDisconnect();
                this.scheduleReconnect();
                return null;
            };
            this.conn.onmessage = (evt: MessageEvent<any>) => {
                this.clearPongTimer();
                this.messageReceivedFromConn(evt);
            };
            this.conn.onerror = (err) => {
                console.error('[WS] 错误', err);
            }
        }
        if (!cb) {
            return this;
        }
        return this.onConnect(cb);
    }

    public auth(token: string): IRequest {
        this.emit(COMMAND_AUTH, token);
        return this;
    }

    public close() {
        if (this.conn) {
            this.startHeartbeat();
            this.conn.close();
            this.conn = undefined;
        }
        
    }
    public emitMessage(websocketMessage: any) {
        this.conn?.send(websocketMessage);
        return this;
    }
    public emit(event: string, data?: any): IRequest {
        if (event === COMMAND_MESSAGE_PING) {
            return this;
        }
        if (typeof data === 'object' && data instanceof FormData) {
            return this.emitForm(event, data);
        }
        this.emitMessage(this.pack(event, data));
        return this;
    }

    public emitForm(event: string, data: FormData): IRequest {
        const items: any = {};
        let count = 0;
        data.forEach((val, key) => {
            if (typeof val === 'object') {
                count++;
                this.uploadService.preview(val).subscribe(text => {
                    count --;
                    items[key] = text;
                    items[key + '_name'] = val.name
                    if (count < 1) {
                        this.emitMessage(this.pack(event, items));
                    }
                });
                return;
            }
            items[key] = /^\d+$/.test(val) ? parseInt(val) : val;
        });
        if (count < 1) {
            this.emitMessage(this.pack(event, items));
        }
        return this;
    }

    public emitBatch(data: {
        [key: string]: any
    }): IRequest {
        eachObject(data, (item, key: string) => {
            this.emit(key, item);
        });
        return this;
    }

    private startHeartbeat() {
        this.stopHeartbeat()
        this.heartbeatTimer = window.setInterval(() => {
            if (this.conn?.readyState !== WebSocket.OPEN) {
                return
            }

            this.emit(COMMAND_HEARTBEAT);
            this.armPongTimer();
        }, HEARTBEAT_INTERVAL_MS)
    }

    private armPongTimer() {
        this.clearPongTimer();
        this.pongTimer = window.setTimeout(() => {
            console.warn('[WS] 心跳超时(未收到 pong),按连接已失效处理并重连');
            try {
                this.conn?.close()
            } catch (e) {
                console.error('[WS] 关闭失效连接时出错', e)
            }
        }, PONG_TIMEOUT_MS);
    }

    private clearPongTimer() {
        if (this.pongTimer) {
            clearTimeout(this.pongTimer);
            this.pongTimer = 0;
        }
    }

    private stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = 0;
        }
        this.clearPongTimer();
    }

    private scheduleReconnect() {
        if (this.retryCount >= this.maxRetries) {
            console.log('[WS] 重连次数已达上限');
            return
        }
        const delay = Math.min(1000 * Math.pow(2, this.retryCount), 30000)
        this.retryCount++
        console.log(`[WS] ${delay / 1000}s 后重连 (第 ${this.retryCount} 次)`)
        this.reconnectTimer = window.setTimeout(() => this.open(), delay)
    }
}
