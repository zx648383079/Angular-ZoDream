import { Component, DestroyRef, Injector, ViewContainerRef, computed, inject, signal, viewChild } from '@angular/core';
import {
    ChatService
} from './chat.service';
import {
    IMessage,
    IFriend,
    IFriendGroup,
    IChatHistory,
    IGroup,
    IChatWith
} from './model';
import { COMMAND_MESSAGE, IRequest, COMMAND_MESSAGE_PING, COMMAND_HISTORY, COMMAND_PROFILE, COMMAND_FRIENDS, COMMAND_GROUPS, NOTIFY_ERROR, NOTIFY_ONLINE_STATUS, NOTIFY_FRIEND_REQUEST, NOTIFY_FRIEND_ACCEPTED, NOTIFY_FRIEND_REJECTED, NOTIFY_FRIEND_REMOVED, NOTIFY_BLOCKED, NOTIFY_GROUP_INVITED, NOTIFY_GROUP_DISSOLVED, NOTIFY_GROUP_REMOVED, NOTIFY_GROUP_JPIN_REQUEST, NOTIFY_KICKED, NOTIFY_MUTED, COMMAND_MESSAGE_REVOKE, COMMAND_MESSAGE_SEND, COMMAND_MESSAGE_TYPING, NOTIFY_READ_RECEIPT, NOTIFY_GROUP_JOIN_RESULT } from './http';
import { emptyValidate } from '../../theme/validators';
import { IEmoji } from '../../theme/models/seo';
import { Recorder } from './recorder';
import { AuthService, ThemeService } from '../../theme/services';
import { ContextMenuComponent } from '../../components/context-menu';
import { IMessageBase } from '../../components/message-container';
import { DialogService } from '../../components/dialog';
import { SearchDialogComponent } from './search/search-dialog.component';
import { IUser } from '../../theme/models/user';
import { ApplyDialogComponent } from './apply/apply-dialog.component';
import { RenameDialogComponent } from './rename/rename-dialog.component';
import { ProfileDialogComponent } from './profile/profile-dialog.component';
import { SelectDialogComponent } from './select/select-dialog.component';
import { form, required } from '@angular/forms/signals';
import { interval, Subscription, switchMap } from 'rxjs';
import { TeamCreateComponent } from './team/create/team-create.component';
import { Router } from '@angular/router';

const LOOP_SPACE_TIME = 20;
interface IChatUser extends IChatWith {
    name: string;
    avatar: string;
}

interface IMessagePing {
    message_count: number;
    apply_count: number;
    data: {
        type: number;
        id: number;
        items: IMessage[];
    }[];
    next_time: number;
}

interface INotifyContext {
    from: number;
    to: number;
    to_type: number;
    message_id: string;
}

@Component({
    standalone: false,
    selector: 'app-chat',
    templateUrl: './chat.component.html',
    styleUrls: ['./chat.component.scss']
})
export class ChatComponent {
    private readonly service = inject(ChatService);
    private readonly authService = inject(AuthService);
    private readonly toastrService = inject(DialogService);
    private readonly themeService = inject(ThemeService);
    private readonly router = inject(Router);
    private readonly injector = inject(Injector);
    private readonly destroyRef = inject(DestroyRef);


    public readonly contextMenu = viewChild(ContextMenuComponent);
    private readonly modalViewContainer = viewChild('modalVC', { read: ViewContainerRef });


    /**
     * 在小尺寸下进入聊天界面
     */
    public readonly roomMode = signal(false);

    public readonly navOpen = signal(false);

    /**
     * 切换分组
     */
    public readonly tabIndex = signal(0);
    /**
     * 进入搜索用户
     */
    public readonly searchMode = signal(false);
    public readonly searchForm = form(signal({
        keywords: ''
    }));

    public readonly histories = signal<IChatHistory[]>([]);
    public readonly friends = signal<IFriendGroup[]>([]);
    public readonly groups = signal<IGroup[]>([]);

    public readonly user = signal<IFriend|null>(null);

    public readonly chatUser = signal<IChatUser|null>(null);

    public readonly page = signal(1);
    private hasMore = true;
    public readonly isLoading = signal(false);
    public readonly messageItems = signal<IMessage[]>([]);
    public readonly messageForm = form(signal({
        content: ''
    }), schemaPath => {
        required(schemaPath.content);
    });
    public readonly recording = signal(false);
    private nextTime = 0;
    private startTime = 0;
    private spaceTime = 0;
    private $timer?: Subscription;
    private recorder: Recorder;


    private request?: IRequest;
    // public editClassify: any = {
    //     id: 0,
    //     name: ''
    // };
    // public editProfile: any = {
    //     remark: '',
    // };

    constructor() {
        this.themeService.titleChanged.next($localize `Chat`);
        this.recorder = new Recorder();
        if (this.service.useWebsocket) {
            this.themeService.fingerprint()
            .pipe(switchMap(sid => this.service.authTicket(sid)))
            .subscribe(res => {
                this.request = this.service.createRequest(res.data);
                this.request.open(() => {
                    this.initRequest();
                });
            });
             
        } else {
            this.request = this.service.createRequest('');
            this.request.open(() => {
                this.initRequest();
            });
        }
        
        this.service.batch({
            [COMMAND_HISTORY]: {},
            [COMMAND_PROFILE]: {},
            [COMMAND_FRIENDS]: {},
            [COMMAND_GROUPS]: {},
        }).subscribe((res: any) => {
            this.friends.set(res[COMMAND_FRIENDS].data);
            this.histories.set(res[COMMAND_HISTORY].data);
            this.user.set(res[COMMAND_PROFILE]);
        });
        this.destroyRef.onDestroy(() => this.request?.close());
    }

    private initRequest() {
        this.request!.on(NOTIFY_ERROR, res => {
            this.toastrService.warning(typeof res === 'object' ? (res.message || '消息被服务端拒绝') : res);
        }).on(COMMAND_MESSAGE, res => {
            if (!res.data) {
                return;
            }
            if (!(res.data instanceof Array)) {
                res.data = [res.data];
            }
            if (res.data.length > 0) {
                this.messageItems.update(v => [...v, ...res.data]);
            }
            if (res.next_time) {
                this.nextTime = res.next_time;
            }
            if (!this.startTime) {
                this.startTime = this.nextTime;
            }
            this.spaceTime = LOOP_SPACE_TIME;
            this.isLoading.set(false);
            this.startTimer();
        }).on(COMMAND_MESSAGE_PING, (res: IMessagePing) => {
            if (res.apply_count > 0) {
                this.tapApplyLog();
            }
            if (res.data && res.data.length > 0 && this.chatUser()) {
                for (const item of res.data) {
                    if (item.type === this.chatUser()!.type && item.id === this.chatUser()!.id) {
                        this.messageItems.update(v => [...v, ...item.items]);
                    }
                }
            }
            if (res.next_time) {
                this.nextTime = res.next_time;
            }
            if (!this.startTime) {
                this.startTime = this.nextTime;
            }
            this.spaceTime = LOOP_SPACE_TIME;
            this.isLoading.set(false);
            this.startTimer();
        }).on(NOTIFY_ONLINE_STATUS, (res: {from: number, online: boolean}) => {
            this.histories.update(v => v.map(i => {
                if (i.id === res.from) {
                    i.user.is_online = res.online;
                }
                return i;
            }));
        }).on(COMMAND_MESSAGE_SEND, (res: IMessage) => {
            this.addMessage(res);
        }).on(NOTIFY_READ_RECEIPT, (res: {from: number}) => {
            
        }).on(COMMAND_MESSAGE_TYPING, (res: {from: number}) => {
            if (!this.isChatWith(res.from, 0)) {
                return;
            }
            // 添加输入标记
        }).on(COMMAND_MESSAGE_REVOKE, (res: {from: number, to: number, to_type: number, message_id: number}) => {
            if (!this.isChatWith(res.to_type > 0 ? res.from : res.to, res.to_type)) {
                return;
            }
            this.messageItems.update(v => v.map(i => {
                if (i.id === res.message_id) {
                    return <IMessage>{
                        type: 99,
                        content: `"${i.user.name}" 撤回一条消息`,
                        user: i.user,
                        created_at: i.created_at
                    };
                }
                return i;
            }));
        }).on(NOTIFY_FRIEND_REQUEST, (res: {from: number}) => {
            this.tapApplyLog();
        }).on(NOTIFY_FRIEND_ACCEPTED, (res: {from: number}) => {
            this.request?.emit(COMMAND_FRIENDS);
        }).on(NOTIFY_FRIEND_REJECTED, (res: {from: number}) => {
            
        }).on(NOTIFY_FRIEND_REMOVED, (res: {from: number}) => {
            this.request?.emit(COMMAND_FRIENDS);
            this.closeIf(res.from, 0);
            this.toastrService.error('好友关系已解除');
        }).on(NOTIFY_BLOCKED, (res: {from: number, message_id: string}) => {
            this.request?.emit(COMMAND_FRIENDS);
            if (!this.isChatWith(res.from, 0)) {
                return;
            }
            if (res.message_id) {
                this.messageItems.update(v => v.filter(i => i.message_id !== res.message_id));
            }
            this.toastrService.error('对方已将你拉黑，无法发送消息');
        }).on(NOTIFY_GROUP_INVITED, (res: {from: number}) => {
            this.request?.emit(COMMAND_GROUPS);
        }).on(NOTIFY_GROUP_DISSOLVED, (res: {to: number}) => {
            this.groups.update(v => v.filter(i => i.id !== res.to));
            if (!this.isChatWith(res.to, 1)) {
                return;
            }
            this.toastrService.error('群已被解散');
            this.closeIf(res.to, 1);
        }).on(NOTIFY_GROUP_REMOVED, (res: {to: number}) => {
            this.groups.update(v => v.filter(i => i.id !== res.to));
            if (!this.isChatWith(res.to, 1)) {
                return;
            }
            this.toastrService.error('你已被移出该群');
            this.closeIf(res.to, 1);
        }).on(NOTIFY_GROUP_JPIN_REQUEST, (res: {from: number}) => {
            this.toastrService.tip('有人申请加入群聊');
            this.tapApplyLog();
        }).on(NOTIFY_GROUP_JOIN_RESULT, (res: {from: number, approved: boolean}) => {
            if (res.approved) {
                this.request?.emit(COMMAND_GROUPS);
            }
            this.toastrService.tip(res.approved ? '入群申请已通过' : '入群申请未通过');
        }).on(NOTIFY_KICKED, _ => {
            this.toastrService.error('该设备已被踢下线，请重新登录');
            this.authService.logout().subscribe(_ => {
                this.router.navigate(['/']);
            });
        }).on(NOTIFY_MUTED, (res: {to: number, message_id: string}) => {
            if (!this.isChatWith(res.to, 1)) {
                return;
            }
            if (res.message_id) {
                this.messageItems.update(v => v.filter(i => i.message_id !== res.message_id));
            }
            this.toastrService.error('你已被禁言，无法发送消息');
        });
    }

    public readonly searchItems = computed(() => {
        const keywords = this.searchForm.keywords().value();
        if (emptyValidate(keywords)) {
            return [];
        }
        const items = [];
        for (const group of this.friends()) {
            for (const item of group.users!) {
                if (item.name.indexOf(keywords) >= 0) {
                    items.push(item);
                }
            }
        }
        return items;
    });

    public tapCloseFilter() {
        this.searchMode.set(false);
        this.searchForm.keywords().value.set('');
    }

    public tapContextMenu(e: MouseEvent, user?: IUser) {
        this.navOpen.set(false);
        this.contextMenu()!.open(e, !user ? [
            {
                name: $localize `Add Group`,
                icon: 'icon-plus',
                onTapped: () => this.tapRename()
            }] : [
            {
                name: $localize `Edit Remark`,
                icon: 'icon-edit',
                onTapped: () => this.tapRename(user)
            },
            {
                name: $localize `Move to Group`,
                icon: 'icon-mark1',
                onTapped: () => this.tapMoveGroup(user)
            },
            {
                name: $localize `View Information`,
                icon: 'icon-user',
                onTapped: () => this.tapProfile(user)
            },
        ]);
        return false;
    }

    
    public toggleDrop() {
        this.navOpen.update(v => !v);
        this.searchMode.set(false);
    }

    public toggleSearch(toggle?: boolean) {
        this.navOpen.set(false);
        this.searchMode.update(v => typeof toggle !== 'undefined' ? toggle : !v);
    }

    /**
     * 点击消息记录开启聊天
     * @param item 
     */
    public tapHistory(item: IChatHistory) {
        this.openChatRoom({
            id: item.item_id,
            type: item.item_type,
            name: item.item_type > 0 ? item.group!.name : (item.friend ? item.friend.name : item.user.name),
            avatar: item.item_type > 0 ? item.group!.logo : item.user.avatar,
        });
    }

    private openChatRoom(item: IChatUser) {
        this.roomMode.set(true);
        if (this.isChatWith(item.id, item.type)) {
            return;
        }
        this.chatUser.set(item);
        this.nextTime = 0;
        this.tapRefresh();
    }

    private isChatWith(id: number, type: number) {
        const current = this.chatUser();
        return current?.type === type && current.id === id;
    }

    private closeIf(id: number, type: number) {
        if (!this.isChatWith(id, type)) {
            return;
        }
        this.chatUser.set(null);
        this.roomMode.set(false);
    }

    /**
     * 点击好友，开启聊天
     * @param item 
     * @returns 
     */
    public tapUser(item: IFriend) {
        if (item.user.id === this.user()!.user.id) {
            return;
        }
        this.openChatRoom({
            id: item.user.id,
            type: 0,
            name: item.name,
            avatar: item.user.avatar,
        });
    }

    /**
     * 点击群，开启群聊天
     * @param item 
     */
    public tapGroup(item: IGroup) {
        this.openChatRoom({
            id: item.id!,
            type: 1,
            name: item.name,
            avatar: item.logo,
        });
    }



    /** 消息操作 start */

    public tapRefresh() {
        this.goPage(1);
    }

    public tapMore() {
        if (!this.hasMore) {
            return;
        }
        this.goPage(this.page() + 1);
    }

    public goPage(page: number) {
        if (this.isLoading() || !this.chatUser()) {
            return;
        }
        this.isLoading.set(true);
        this.request?.emit(COMMAND_MESSAGE, {
            type: this.chatUser()!.type,
            id: this.chatUser()!.id
        });
    }

    public tapVoice() {
        this.recorder.open(() => {
            if (this.recorder.isPaused) {
                this.recorder.start();
                this.recording.set(true);
                return;
            }
            this.recorder.stop();
            this.recording.set(false);
            const blob = this.recorder.toBlob();
            if (!blob) {
                this.toastrService.warning($localize `Recording failed`);
                return;
            }
            const form = new FormData();
            form.append('file', blob, 'voice.mp3');
            this.service.sendVoice(this.chatUser()!, form).subscribe(res => this.addMessage(res.data));
        });
    }

    public tapEmoji(item: IEmoji) {
        this.messageForm.content().value.update(v => v + (item.type > 0 ? item.content : '[' + item.name + ']'));
    }

    public uploadImage(event: any) {
        const files = event.target.files as FileList;
        this.service.sendImage(this.chatUser()!, files).subscribe(res => this.addMessage(res.data));
    }

    public uploadVideo(event: any) {
        const files = event.target.files as FileList;
        this.service.sendVideo(this.chatUser()!, files).subscribe(res => this.addMessage(res.data));
    }

    public uploadFile(event: any) {
        const files = event.target.files as FileList;
        this.service.sendFile(this.chatUser()!, files).subscribe(res => this.addMessage(res.data));
    }

    public tapSend() {
        if (this.messageForm().invalid()) {
            return;
        }
        this.service.sendText(this.chatUser()!, this.messageForm.content().value())
            .subscribe(res => this.addMessage(res.data));
        this.messageForm.content().value.set('');
    }

    public tapInvoke(item: IMessageBase) {
        this.service.revoke({
            ...this.chatUser(),
            message: item.id
        }).subscribe({
            next: _ => {},
            error: err => this.toastrService.error(err)
        });
    }

    private addMessage(data: IMessage|IMessage[]) {
        if (!data) {
            return;
        }
        if (data instanceof Array) {
            this.messageItems.update(v => [...v, ...data]);
        } else {
            this.messageItems.update(v => [...v, data]);
        }
    }

    private startTimer() {
        if (this.$timer) {
            return;
        }
        this.$timer = interval(1000).subscribe(() => {
            if (this.isLoading()) {

            }
            if (!this.chatUser()) {
                return;
            }
            this.spaceTime --;
            if (this.spaceTime < 0) {
                this.tapNext();
            }
        });
    }

    private tapNext() {
        this.isLoading.set(true);
        this.request?.emit(COMMAND_MESSAGE_PING, {
            type: this.chatUser()!.type,
            id: this.chatUser()!.id,
            start_time: this.nextTime,
        });
    }

    private stopTimer() {
        if (this.$timer) {
            this.$timer.unsubscribe();
            this.$timer = undefined;
        }
    }

    /** 消息操作 end */

    public tapApplyLog() {
        this.navOpen.set(false);
        const modalRef = this.modalViewContainer()!.createComponent(ApplyDialogComponent, {
            injector: this.injector
        });
        modalRef.instance.open(() => {
            modalRef.destroy();
        });
    }

    public tapRename(user?: IUser) {
        this.navOpen.set(false);
        const modalRef = this.modalViewContainer()!.createComponent(RenameDialogComponent, {
            injector: this.injector
        });
        modalRef.instance.open(() => {
            modalRef.destroy();
        });
    }

    public tapProfile(user?: IUser) {
        this.navOpen.set(false);
        const modalRef = this.modalViewContainer()!.createComponent(ProfileDialogComponent, {
            injector: this.injector
        });
        modalRef.instance.open(user ?? this.user()!.user, () => {
            modalRef.destroy();
        });
    }

    public tapTeamCreate() {
        this.navOpen.set(false);
        const modalRef = this.modalViewContainer()!.createComponent(TeamCreateComponent, {
            injector: this.injector
        });
        modalRef.instance.open(() => {
            modalRef.destroy();
        });
    }

    public tapMoveGroup(item: IUser) {
        this.navOpen.set(false);
        const modalRef = this.modalViewContainer()!.createComponent(SelectDialogComponent, {
            injector: this.injector
        });
        modalRef.instance.open(this.friends(), 0, res => {
            if (res) {
                this.service.friendMove({user: item.id, group: modalRef.instance.selected()}).subscribe(_ => {});
            }
            modalRef.destroy();
        });
    }

    public tapAdd(event: Event) {
        event.stopPropagation();
        const modalRef = this.modalViewContainer()!.createComponent(SearchDialogComponent, {
            injector: this.injector
        });
        modalRef.instance.open(() => {
            modalRef.destroy();
        });
    }
}
