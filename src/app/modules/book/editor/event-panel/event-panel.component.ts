import { Component, inject, input, signal } from '@angular/core';
import { BookService } from '../book.service';
import { IBookEvent } from '../../model';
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
        name: '',
        content: ''
    }), schemaPath => {
        required(schemaPath.content, {message: 'Content is required.'});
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
        this.subOpen.set(true);
    }

    public tapSubmit(e?: ButtonEvent) {
        if (this.editForm().invalid()) {
            return;
        }
        e?.enter();
        this.service.eventSave({
            book: this.targetId(),
            ...this.editForm().value()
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
                this.items.set(res.data);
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
