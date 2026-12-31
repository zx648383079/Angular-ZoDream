import { Component, input, output, signal } from '@angular/core';
import { IMessageBase } from '../model';
import { IBlockItem } from '../../link-rule';

@Component({
    standalone: false,
    selector: 'app-msg-bonus-node',
    templateUrl: './bonus-node.component.html',
    styleUrls: ['./bonus-node.component.scss'],
    host: {
        '[class.--with-open]': 'isOpen()'
    }
})
export class BonusNodeComponent {
    public readonly value = input.required<IMessageBase>();
    public readonly isOpen = signal(false);
    public readonly modalVisible = signal(false);
    public readonly isExpired = signal(true);
    public readonly tapped = output<IBlockItem>();

    public tapOpen() {
        if (!this.modalVisible()) {
            this.modalVisible.set(true);
            return;
        }
        if (this.isExpired()) {
            return;
        }
        this.isOpen.set(true);
    }

    public tapClose() {
        this.modalVisible.set(false);
    }
}
