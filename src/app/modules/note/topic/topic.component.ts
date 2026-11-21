import { Component, inject, signal } from '@angular/core';
import { INote, INoteTopic } from '../model';
import { NoteService } from '../note.service';
import { DialogService } from '../../../components/dialog';
import { ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';

@Component({
    standalone: false,
    selector: 'app-note-topic',
    templateUrl: './topic.component.html',
    styleUrls: ['./topic.component.scss']
})
export class TopicComponent {

    private readonly service = inject(NoteService);
    private readonly toastrService = inject(DialogService);
    private readonly route = inject(ActivatedRoute);
    private readonly location = inject(Location);

    public readonly isLoading = signal(false);
    public readonly data = signal<INoteTopic|null>(null);
    public readonly items = signal<INote[]>([]);

    constructor() {
        this.route.params.subscribe(params => {
            this.load(params['id']);
        });
    }

    public tapBack() {
        this.location.back();
    }

    public load(id: number) {
        if (id < 1) {
            return;
        }
        this.isLoading.set(true);
        this.service.topic(id).subscribe({
            next: res => {
                this.isLoading.set(false);
                this.data.set({...res, data: undefined});
                this.items.set(res.data!);
            },
            error: err => {
                this.isLoading.set(false);
                this.toastrService.error(err);
            }
        })
    }

    public tapEditTopic() {
        this.toastrService.prompt(this.data()!.title, title => {
            this.service.topicSave({
                id: this.data()?.id,
                title,
            }).subscribe({
                next: res => {
                    this.data.update(v => {
                        return {...v!, title: res.title};
                    });
                    this.toastrService.success($localize `Save successfully`);
                },
                error: err => {
                    this.toastrService.error(err);
                }
            });
        });
    }

    public tapAdd() {
        this.toastrService.prompt('', content => {
            this.service.save({
                content,
                topic_id: this.data()?.id
            }).subscribe({
                next: res => {
                    this.items.update(v => [...v, res]);
                    this.toastrService.success($localize `Add note successfully`);
                },
                error: err => {
                    this.toastrService.error(err);
                }
            });
        });
    }


    public tapRemove(item: INote) {
        this.toastrService.confirm($localize `Are you sure you want to delete this note? `, () => {
            this.service.remove(item.id).subscribe({
                next: res => {
                    if (!res.data) {
                        return;
                    }
                    this.toastrService.success($localize `successfully deleted! `);
                    this.items.update(v => {
                        return v.filter(it => {
                            return it.id !== item.id;
                        });
                    });
                },
                error: err => {
                    this.toastrService.warning(err);
                }
            });
        });
    }

    public tapRemoveTopic() {
        const item = this.data()!;
        this.toastrService.confirm($localize `Are you sure you want to delete this topic? `, () => {
            this.service.topicRemove(item.id).subscribe({
                next: res => {
                    if (!res.data) {
                        return;
                    }
                    this.toastrService.success($localize `successfully deleted! `);
                    this.tapBack();
                },
                error: err => {
                    this.toastrService.warning(err);
                }
            });
        });
    }
}
