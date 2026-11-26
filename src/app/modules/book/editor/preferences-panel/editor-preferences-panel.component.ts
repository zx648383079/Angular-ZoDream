import { Component, inject, input, signal } from '@angular/core';
import { BookService } from '../book.service';
import { IBookRule } from '../../model';
import { form, required } from '@angular/forms/signals';
import { DialogService } from '../../../../components/dialog';
import { ButtonEvent } from '../../../../components/form';

@Component({
    standalone: false,
    selector: 'app-editor-preferences-panel',
    templateUrl: './editor-preferences-panel.component.html',
    styleUrls: ['./editor-preferences-panel.component.scss'],
})
export class EditorPreferencesPanelComponent {
    private readonly service = inject(BookService);
    private readonly toastrService = inject(DialogService);

    public readonly visible = signal(false);
    public readonly targetId = input(0);
    public readonly subOpen = signal(false);
    public readonly items = signal<IBookRule[]>([]);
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
        this.tapRefresh();
        this.booted = true;
    }
    public close() {
        this.subOpen.set(false);
        this.visible.set(false);
    }

    public tapAdd() {
        this.editForm().value.set({
            id: 0,
            name: '',
            content: ''
        });
        this.subOpen.set(true);
    }

    public tapCopy(item: IBookRule) {
        navigator.clipboard.writeText(item.content).then(
            () => {
                this.toastrService.success($localize `Copy successfully`);
            },
            () => {
                this.toastrService.warning($localize `Copy failed`);
            }
        )
    }

    public tapEdit(item: IBookRule) {
        this.editForm().value.set({
            id: item.id,
            name: item.name,
            content: item.content
        });
        this.subOpen.set(true);
    }

    public tapSubmit(e?: ButtonEvent) {
        if (this.editForm().invalid()) {
            return;
        }
        e?.enter();
        this.service.ruleSave({
            book: this.targetId(),
            ...this.editForm().value()
        }).subscribe({
            next: _ => {
                e?.reset();
                this.subOpen.set(false);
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
        this.service.ruleList({...queries, book: this.targetId()}).subscribe({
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

    public tapRemove(item: IBookRule) {
        this.toastrService.confirm('确定删除“' + item.name + '”设定？', () => {
            this.service.ruleRemove(this.targetId(), item.id).subscribe(res => {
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
