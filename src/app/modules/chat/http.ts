import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { eachObject } from '../../theme/utils';

export const COMMAND_AUTH = 'auth';
export const COMMAND_HEARTBEAT = 'heartbeat';

export const COMMAND_PROFILE = 'chat/user';
export const COMMAND_MESSAGE = 'chat/message';
export const COMMAND_HISTORY = 'chat/chat';
export const COMMAND_FRIENDS = 'chat/friend';
export const COMMAND_GROUPS = 'team';

export const COMMAND_MESSAGE_PING = 'chat/message/ping';
export const COMMAND_MESSAGE_SEND = 'chat/message/send';
export const COMMAND_MESSAGE_REVOKE = 'chat/message/revoke'; // 撤回
export const COMMAND_MESSAGE_TYPING = 'chat/message/typing'; // 输入中...

export const NOTIFY_PONG = 'pong';
export const NOTIFY_ERROR = 'error';
export const NOTIFY_READ_RECEIPT = 'read_receipt';
export const NOTIFY_ONLINE_STATUS = 'online_status';

export const NOTIFY_FRIEND_REQUEST = 'friend_request';
export const NOTIFY_FRIEND_ACCEPTED = 'friend_accepted';
export const NOTIFY_FRIEND_REJECTED = 'friend_rejected';
export const NOTIFY_FRIEND_REMOVED = 'friend_removed';
export const NOTIFY_BLOCKED = 'blocked';


export const NOTIFY_GROUP_INVITED = 'group_invited';
export const NOTIFY_GROUP_DISSOLVED = 'group_dissolved';
export const NOTIFY_GROUP_REMOVED = 'group_removed';
export const NOTIFY_GROUP_JPIN_REQUEST = 'group_join_request';
export const NOTIFY_GROUP_JOIN_RESULT = 'group_join_result';
export const NOTIFY_KICKED = 'kicked';
export const NOTIFY_MUTED = 'muted';



export type RequestCallback = (data?: any) => void;

export interface IRequest {
    open(cb: () => void): IRequest;
    emit(event: string, data?: any): IRequest;
    emitBatch(data: {
        [key: string]: any
    }): IRequest;
    trigger(event: string, data?: any): void;
    on(event: string|string[], cb: RequestCallback): IRequest;
    off(event: string|string[]): IRequest;
    close(): void;
}

export class HttpRequest implements IRequest {
    constructor(
        private http: HttpClient
    ) {
    }

    private listeners: {
        [key: string]: RequestCallback[]
    } = {};

    public open(cb: () => void): IRequest {
        cb()
        return this;
    }
    public emit(event: string, data?: any): IRequest {
        let request: Observable<any>;
        if ([COMMAND_PROFILE].indexOf(event) >= 0) {
           request = this.http.get(event, {
               params: data
           });
        } else if ([''].indexOf(event) >= 0) {
            request = this.http.delete(event, {
                params: data
            });
        } else {
            request = this.http.post(event, data);
        }
        request.subscribe(res => {
            if ([COMMAND_MESSAGE_TYPING].indexOf(event) >= 0) {
                return;
            }
            this.trigger(event, res);
        });
        return this;
    }

    public emitBatch(data: {
        [key: string]: any
    }): IRequest {
        this.http.post('chat/batch', data).subscribe(res => {
            eachObject(res, (item, key: string) => {
                if (key.indexOf('chat/') < 0) {
                    return;
                }
                this.trigger(key, item);
            });
        });
        return this;
    }

    public trigger(event: string, data?: any): void {
        if (!Object.hasOwn(this.listeners, event)) {
            return;
        }
        this.listeners[event].map(cb => {
            cb(data);
        });
    }

    public on(event: string|string[], cb: RequestCallback): IRequest {
        eachObject(event, item => {
            if (!event) {
                return;
            }
            if (!Object.hasOwn(this.listeners, item)) {
                this.listeners[item] = [];
            }
            this.listeners[item].push(cb);
        });
        return this;
    }

    public off(event: string|string[]): IRequest {
        eachObject(event, item => {
            if (!event) {
                return;
            }
            if (!Object.hasOwn(this.listeners, item)) {
                return;
            }
            this.listeners[item] = [];
        });
        return this;
    }
    public close(): void {
    }
}
