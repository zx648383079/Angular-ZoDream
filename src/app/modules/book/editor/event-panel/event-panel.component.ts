import { Component, inject, input, signal } from '@angular/core';
import { BookService } from '../book.service';
import { IBookEvent, IBookEventNode } from '../../model';
import { form, required } from '@angular/forms/signals';
import { DialogService } from '../../../../components/dialog';
import { ButtonEvent } from '../../../../components/form';

@Component({
    standalone: false,
    selector: 'app-editor-event-panel',
    templateUrl: './event-panel.component.html',
    styleUrls: ['./event-panel.component.scss']
})
export class EditorEventPanelComponent {
    private readonly service = inject(BookService);
    private readonly toastrService = inject(DialogService);

    public readonly visible = signal(false);
    public readonly targetId = input(0);
    public readonly subOpen = signal(false);
    public readonly items = signal<IBookEvent[]>([]);
    private hasMore = true;
    public readonly isLoading = signal(false);
    public readonly queries = form(signal({
        keywords: '',
        page: 1,
        per_page: 20,
    }));
    public readonly editForm = form(signal({
        id: 0,
        name: '',
        description: '',
        items: <IBookEventNode[]>[]
    }), schemaPath => {
        required(schemaPath.description, {message: 'Content is required.'});
        required(schemaPath.name, {message: 'Name is required.'});
    });
    private booted = false;

    public open() {
        this.visible.set(true);
    }
    public close() {
        this.subOpen.set(false);
        this.visible.set(false);
    }

    public tapAdd() {
        this.editForm().value.set({
            id: 0,
            name: '',
            description: '',
            items: []
        });
        this.subOpen.set(true);
    }

    public tapAddNode() {
        this.editForm.items().value.update(v => [...v, {
            time: '',
            content: ''
        }]);
    }

    public tapRemoveNode(i: number) {
        this.editForm.items().value.update(v => v.filter((_, j) => j !== i));
    }

    public tapEdit(item: IBookEvent) {
        if (!item.items) {
            item.items = item.content ? JSON.parse(item.content) : [];
        }
        this.editForm().value.set({
            id: item.id,
            name: item.name,
            description: item.description,
            items: item.items!
        });
        this.subOpen.set(true);
    }

    public tapSubmit(e?: ButtonEvent) {
        if (this.editForm().invalid()) {
            return;
        }
        const data = this.editForm().value() as any;
        data.items = data.items.filter((i: IBookEventNode) => i.content);
        if (data.items.length > 0) {
            data.start_at = data.items[0].time;
            data.end_at = data.items[data.items.length - 1].time;
        }
        data.content = JSON.stringify(data.items);
        e?.enter();
        this.service.eventSave({
            book: this.targetId(),
            ...data
        }).subscribe({
            next: _ => {
                e?.reset();
                this.tapRefresh();
            },
            error: _ => {
                e?.reset();
            }
        });
    }

    public tapRefresh() {
        this.goPage(1);
    }

    public tapMore() {
        if (!this.hasMore) {
            return;
        }
        this.goPage(this.queries.page().value() + 1);
    }

    public goPage(page: number) {
        if (this.isLoading()) {
            return;
        }
        this.isLoading.set(true);
        const queries = {...this.queries().value(), page};
        this.service.eventList({...queries, book: this.targetId()}).subscribe({
            next: res => {
                this.hasMore = res.paging.more;
                this.isLoading.set(false);
                this.items.set(res.data.map(i => {
                    i.items = i.content ? JSON.parse(i.content) : [];
                    return i;
                }));
                this.queries().value.set(queries);
            },
            error: () => {
                this.isLoading.set(false);
            }
        });
    }

    public tapSearch(e: Event) {
        e.preventDefault();
        this.tapRefresh();
    }

    public tapRemove(item: IBookEvent) {
        this.toastrService.confirm('确定删除“' + item.name + '”事件？', () => {
            this.service.eventRemove(this.targetId(), item.id).subscribe(res => {
                if (!res.data) {
                    return;
                }
                this.toastrService.success($localize `Delete Successfully`);
                this.items.update(v => {
                    return v.filter(it => {
                        return it.id !== item.id;
                    });
                });
            });
        });
    }
}
