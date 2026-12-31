import { Component, DestroyRef, HostListener, computed, inject, output, signal } from '@angular/core';
import { ButtonEvent } from '../../form';

/** 支付密码位数 */
const PIN_LENGTH = 6;

/**
 * 手机支付弹窗
 *
 * 用法：
 *   <app-pay-dialog #pay (paid)="onPaid($event)" (cancelled)="onCancelled()" />
 *   modal.open(128); // 或者 modal.open(128, password => {...})
 */
@Component({
    standalone: false,
    selector: 'app-pay-dialog',
    templateUrl: './pay-dialog.component.html',
    styleUrls: ['./pay-dialog.component.scss']
})
export class PayDialogComponent implements ButtonEvent {
    private readonly destroyRef = inject(DestroyRef);

    /** 是否显示 */
    public readonly visible = signal(false);
    /** 支付金额 */
    public readonly value = signal(0);
    /** 已输入的密码 */
    public readonly pin = signal('');
    /** 校验中 */
    public readonly loading = signal(false);
    /** 支付成功 */
    public readonly success = signal(false);
    /** 错误提示 */
    public readonly error = signal('');
    /** 错误抖动 */
    public readonly shake = signal(false);

    /** 支付成功事件，参数为金额 */
    public readonly paid = output<number>();
    /** 取消支付事件 */
    public readonly cancelled = output<void>();

    /** 密码输入格 */
    public readonly pinSlots = Array.from({ length: PIN_LENGTH });
    /** 数字键盘按键：'' 为空白占位，'del' 为删除；数字键每次打开及密码错误后随机乱序 */
    public readonly keys = signal<string[]>([]);

    /** 金额显示文本 */
    public readonly amountText = computed(() => {
        const value = Number(this.value()) || 0;
        return new Intl.NumberFormat('zh-CN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(value);
    });

    /** 支付成功回调 */
    private confirmFn?: (password: string) => void;
    private timers: ReturnType<typeof setTimeout>[] = [];

    constructor() {
        this.shuffleKeys();
        this.destroyRef.onDestroy(() => this.clearTimer());
    }

    /**
     * 显示弹窗
     * @param value 支付金额
     * @param cb 支付成功回调
     */
    public open(value: number, cb?: (password: string) => void) {
        this.reset();
        this.value.set(value);
        this.confirmFn = cb;
        this.shuffleKeys();
        this.visible.set(true);
    }

    /**
     * 关闭弹窗
     * @param result 是否为支付成功后的关闭
     */
    public close(result = false) {
        if (this.loading()) {
            return;
        }
        this.visible.set(false);
        this.clearTimer();
        if (!result) {
            this.cancelled.emit();
        }
    }

    /**
     * 数字键盘输入
     * @param key 数字或 del
     */
    public tapKey(key: string) {
        if (this.loading() || this.success()) {
            return;
        }
        if (key === 'del') {
            this.pin.update(v => v.slice(0, -1));
            this.error.set('');
            return;
        }
        if (!/^\d$/.test(key) || this.pin().length >= PIN_LENGTH) {
            return;
        }
        this.pin.update(v => (v + key).slice(0, PIN_LENGTH));
        this.error.set('');
        // 输满 6 位自动确认
        if (this.pin().length === PIN_LENGTH) {
            this.enter();
        }
    }

    /**
     * 确认支付，进入校验状态（输满 6 位自动调用）
     */
    public enter() {
        if (this.loading() || this.success() || this.pin().length < PIN_LENGTH) {
            return;
        }
        this.loading.set(true);
        this.error.set('');
        // 演示：模拟接口校验，真实项目替换为支付接口请求
        this.setTimer(() => {
            this.loading.set(false);
            // 演示：000000 视为密码错误
            if (this.pin() === '000000') {
                this.fail('支付密码错误，请重新输入');
                return;
            }
            this.succeed();
        }, 600);
    }

    /**
     * 恢复初始状态
     */
    public reset() {
        this.clearTimer();
        this.pin.set('');
        this.loading.set(false);
        this.success.set(false);
        this.error.set('');
        this.shake.set(false);
    }

    /** 支付成功：展示成功动画后自动关闭并触发回调 */
    private succeed() {
        const password = this.pin();
        this.success.set(true);
        this.setTimer(() => {
            this.close(true);
            this.paid.emit(this.value());
            this.confirmFn && this.confirmFn(password);
        }, 900);
    }

    /** 校验失败：清空密码并抖动提示，同时打乱键盘 */
    private fail(message: string) {
        this.pin.set('');
        this.loading.set(false);
        this.error.set(message);
        this.shake.set(true);
        this.shuffleKeys();
        this.setTimer(() => this.shake.set(false), 460);
    }

    /**
     * 打乱数字键盘：0-9 随机分布在除空白格和删除键外的位置，
     * 空白格固定在左下角、删除键固定在右下角，避免影响操作习惯
     */
    private shuffleKeys() {
        const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
        // Fisher-Yates 洗牌
        for (let i = digits.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [digits[i], digits[j]] = [digits[j], digits[i]];
        }
        // 4 行 3 列：前 9 位为数字，第 10 位为空白，第 11 位为数字，第 12 位为删除
        digits.splice(9, 0, '');
        digits.push('del');
        this.keys.set(digits);
    }

    /**
     * 支持电脑键盘输入，方便调试
     */
    @HostListener('document:keydown', ['$event'])
    public onKeydown(event: KeyboardEvent) {
        if (!this.visible()) {
            return;
        }
        const target = event.target as HTMLElement | null;
        if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) {
            return;
        }
        if (/^\d$/.test(event.key)) {
            this.tapKey(event.key);
        } else if (event.key === 'Backspace') {
            this.tapKey('del');
        } else if (event.key === 'Escape') {
            this.close();
        }
    }

    private setTimer(fn: () => void, delay: number) {
        const timer = setTimeout(() => {
            this.timers = this.timers.filter(id => id !== timer);
            fn();
        }, delay);
        this.timers.push(timer);
    }

    private clearTimer() {
        this.timers.forEach(id => clearTimeout(id));
        this.timers = [];
    }
}
