import { Component, inject, input, signal } from '@angular/core';
import { IBookMap } from '../../model';
import { BookService } from '../book.service';
import { form, required } from '@angular/forms/signals';
import { DialogEvent } from '../../../../components/dialog';

@Component({
    standalone: false,
    selector: 'app-editor-map-panel',
    templateUrl: './editor-map-panel.component.html',
    styleUrls: ['./editor-map-panel.component.scss']
})
export class EditorMapPanelComponent {

    private readonly service = inject(BookService);

    public readonly visible = signal(false);
    public readonly targetId = input(0);
    public readonly items = signal<IBookMap[]>([]);

    public readonly editForm = form(signal({
        id: 0,
        name: '',
        content: ''
    }), schemaPath => {
        required(schemaPath.content, {message: 'Content is required.'});
        required(schemaPath.name, {message: 'Name is required.'});
    });

    private booted = false;

    public open() {
        this.visible.set(true);
        if (this.booted) {
            return;
        }
        this.booted = true;
        this.load();
    }
    public close() {
        this.visible.set(false);
    }

    public tapAdd(modal: DialogEvent) {
        this.editForm().value.set({
            id: 0,
            name: '',
            content: ''
        });
        modal.open(() => {
            
        }, () => this.editForm().valid());
    }

    private load() {
        this.service.mapList(this.targetId()).subscribe(res => {
            this.items.set(res.data);
        });
    }
}
