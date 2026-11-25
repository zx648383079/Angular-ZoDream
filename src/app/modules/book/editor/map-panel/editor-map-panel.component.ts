import { Component, input, signal } from '@angular/core';
import { IBookMap } from '../../model';

@Component({
    standalone: false,
    selector: 'app-editor-map-panel',
    templateUrl: './editor-map-panel.component.html',
    styleUrls: ['./editor-map-panel.component.scss']
})
export class EditorMapPanelComponent {

    public readonly visible = signal(false);
    public readonly targetId = input(0);
    public readonly items = signal<IBookMap[]>([]);

    public open() {
        this.visible.set(true);
    }
    public close() {
        this.visible.set(false);
    }
}
