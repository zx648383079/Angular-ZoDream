import { Component, HostListener, inject, signal } from '@angular/core';
import { INote, INoteTopic } from '../model';
import { NoteService } from '../note.service';
import { DialogService } from '../../../components/dialog';
import { ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { parseNumber } from '../../../theme/utils';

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
    public readonly isEditing = signal(false);
    public readonly data = signal<INoteTopic|null>(null);
    public readonly items = signal<INote[]>([]);

    public readonly isUpdated = signal(false);

    private mouseMoveListeners: {
        move?: (p: MouseEvent) => void,
        finish?: (p: MouseEvent, i?: number) => void,
    } = {
        move: undefined,
        finish: undefined,
    };

    constructor() {
        this.route.params.subscribe(params => {
            this.load(params['id']);
        });
    }

    @HostListener('document:mousemove', ['$event'])
    public onMouseMove(e: MouseEvent) {
        if (!this.isEditing()) {
            return;
        }
        if (this.mouseMoveListeners.move) {
            this.mouseMoveListeners.move(e);
        }
    }

    @HostListener('document:mouseup', ['$event'])
    public onMouseUp(event: MouseEvent) {
        if (!this.isEditing()) {
            return;
        }
        if (this.mouseMoveListeners.finish) {
            this.mouseMoveListeners.finish(event);
        }
    }

    public onMoveStart(start: MouseEvent, i: number) {
        if (!this.isEditing()) {
            return;
        }
        let x = start.clientX;
        let y = start.clientY;
        const item = this.items()[i];
        this.move(event => {
            item.styles!.x += event.clientX - x;
            item.styles!.y += event.clientY - y;
            x = event.clientX;
            y = event.clientY;
        }, _ => {
            item.properties = `${item.styles!.x},${item.styles!.y}`;
            this.isUpdated.set(true);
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
                const column = Math.max(Math.floor(window.innerWidth / 400), 1);
                this.items.set(res.data!.map((i, j) => {
                    if (i.properties) {
                        const args = i.properties.split(',')
                        i.styles = {
                            x: parseNumber(args[0]),
                            y: args.length > 1 ? parseNumber(args[1]) : 0
                        };
                    } else {
                        i.styles = {x: j % column * 400, y: Math.floor(j / column) * 200};
                    }
                    return i;
                }));
            },
            error: err => {
                this.isLoading.set(false);
                this.toastrService.error(err);
            }
        })
    }

    public toggleEditing() {
        if (!this.data()?.is_editable) {
            return;
        }
        this.isEditing.update(v => !v);
        this.mouseMoveListeners = {move: undefined, finish: undefined};
    }

    public toggleVisible() {
        this.data.update(v => {
            if (!v) {
                return v;
            }
            return {...v, status: v?.status > 0 ? 0 : 1};
        });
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

    public tapSave() {
        if (!this.isEditing()) {
            return;
        }
        this.toastrService.confirm($localize `Are you sure you want to save? `, () => {
            this.service.topicBatchSave({
                id: this.data()?.id,
                items: this.items().map(i => {
                    return {
                        id: i.id,
                        properties: `${i.styles!.x},${i.styles!.y}`
                    };
                })
            }).subscribe({
                next: _ => {
                    this.isUpdated.set(false);
                    this.toastrService.success($localize `successfully deleted! `);
                },
                error: err => {
                    this.toastrService.warning(err);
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

    public move(move: (event: MouseEvent) => void, finish?: (event: MouseEvent, i?: number) => void) {
        this.mouseMoveListeners = {
            move,
            finish: (event, i) => {
                this.mouseMoveListeners = {move: undefined, finish: undefined};
                finish && finish(event, i);
            },
        };
    }
}
