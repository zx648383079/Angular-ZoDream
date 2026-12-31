import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { IMessageBase } from '../../../components/message-container';
import { form, required } from '@angular/forms/signals';
import { ButtonEvent } from '../../../components/form';
import { DialogService } from '../../../components/dialog';
import { IUser } from '../../../theme/models/user';
import { ThemeService } from '../../../theme/services';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { assetUri, randomInt } from '../../../theme/utils';
import { PayDialogComponent } from '../../../components/desktop';

@Component({
    standalone: false,
    selector: 'app-example-chatroom',
    templateUrl: './chatroom.component.html',
    styleUrls: ['./chatroom.component.scss']
})
export class ExampleChatroomComponent {
    private readonly destroyRef = inject(DestroyRef);
    private readonly themeService = inject(ThemeService);
    private readonly toastrService = inject(DialogService);

    public readonly items = signal<IMessageBase[]>([]);
    public readonly offsetLeft = signal(0);
    public readonly dataForm = form(signal({
        content: ''
    }), schemaPath => {
        required(schemaPath.content);
    });

    public readonly authUser = signal<IUser>({
        id: 9,
        name: 'guest',
        avatar: assetUri('assets/images/favicon.png'),
    } as any);

    private guid = 0;
    


    public readonly wordLength = computed(() => {
        return this.dataForm.content().value().length;
    });

    constructor() {
        this.themeService.navigationChanged.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
            this.offsetLeft.set(res.paneWidth);
        });
        this.testNotify(`"${this.authUser().name}" 进入聊天室`);
        this.testReply('欢迎');
        this.testReply({
            type: 1,
            content: 'assets/images/banner.jpg'
        }, 2);
        this.testReply({
            type: 2,
            content: 'assets/upload/video/20220829/1661746299908014.mp4'
        }, 3);
        this.testReply({
            type: 3,
            content: 'assets/upload/video/20210625/1624626002936451.mp3'
        }, 4);
        this.testReply({
            type: 4,
            content: '[文件]',
            extra_rule: [
                {f: 'assets/images/file/20230620/1687271870688342.pdf'}
            ]
        }, 5);
        this.testReply({
            type: 70,
            content: '红包'
        }, 6);
        this.testReply({
            type: 71,
            content: '红包'
        }, 7);
        this.testReply({
            type: 72,
            content: '红包'
        }, 7);
        this.testReply({
            type: 66,
            content: '红包'
        }, 8);
        this.testReply({
            type: 80,
            content: JSON.stringify([
                {title: '专题', thumb: 'assets/images/banner.jpg', description: 'aaaa'},
                {title: '新闻1', thumb: 'assets/images/thumb.jpg', description: 'vbbbb'},
                {title: '新闻2', thumb: 'assets/images/thumb.jpg', description: 'ccccc'},
                {title: '新闻3', thumb: 'assets/images/thumb.jpg', description: 'dddddd'},
            ])
        }, 9);
        this.testReply({
            type: 60,
            content: '转发'
        }, 9);

        this.testReply({
            type: 90,
            content: '确定执行此操作？'
        }, 10);

        this.testReply({
            type: 50,
            content: '请求通话'
        }, 11);

        this.testReply({
            type: 55,
            content: JSON.stringify(this.authUser())
        }, 12);
        this.testReply({
            type: 81,
            content: '内容',
            extra_rule: [
                {s: 'zodream', l: 'https://zodream.cn'},
                {s: 'it home', l: 'https://ithome.com'}
            ]
        }, 13);

        this.testReply({
            type: 88,
            content: JSON.stringify([

            ])
        }, 15);
    }

    public tapCall() {
        this.send({
            type: 50,
            content: '请求通话'
        });
    }
    public tapVoice() {

    }
    public tapBonus(modal: PayDialogComponent) {
        modal.open(6);
    }

    public tapSend(e?: ButtonEvent) {
        if (this.dataForm().invalid()) {
            this.toastrService.warning($localize `Please input the content`);
            return;
        }
        e?.enter();
        const data = this.dataForm().value();
        this.send({
            content: data.content,
            type: 0,
        }, quote => {
            e?.reset();
            this.testReply({
                type: 0,
                content: 'haha',
                quote: quote.type === 0 ? quote : undefined 
            }, 2);
        });
        this.dataForm.content().value.set('');
    }

    private send(data: IMessageBase|any, cb?: (data: IMessageBase) => void) {
        data.id = ++this.guid;
        data.created_at = new Date();
        data.user = this.authUser();
        data.send_state = 0;
        this.items.update(v => [...v, data]);
        setTimeout(() => {
            data.send_state = 2;
            cb && cb(data);
        }, 1000);
    }

    private testNotify(text: string) {
        this.items.update(v => {
            v.push({
                id: ++this.guid,
                type: 99,
                content: text,
                created_at: new Date(),
            } as any);
            return [...v];
        });
    }

    private testReply(data: any, lazy: number = 0) {
        if (typeof data !== 'object') {
            data = {
                content: data,
                type: 0,
            };
        }
        const id = randomInt(0, 100);
        const avatars = [
            'assets/images/avatar/0.png',
            'assets/images/avatar/1.png',
            'assets/images/zd.jpg',
            'assets/images/wx.jpg',
            'assets/images/thumb.jpg',
            'assets/images/zx.jpg',
            'assets/images/tool.png',
            'assets/images/icon/baidu.png',
            'assets/images/icon/bilibili.png',
            'assets/images/icon/taobao.png',
            'assets/images/icon/bing.png',
            'assets/images/icon/google.png',
            'assets/images/icon/jd.png',
        ];
        const next = {
            ...data,
            id: ++this.guid,
            user: {
                id,
                name: 'user' + id,
                avatar: assetUri(avatars[randomInt(0, avatars.length - 1)]),
            },
            created_at: new Date(),
            send_state: 1
        };
        const cb = () => this.items.update(v => [...v, next]);
        if (lazy < 1) {
            cb();
            return;
        }
        setTimeout(cb, lazy * 1000);
    }
}
