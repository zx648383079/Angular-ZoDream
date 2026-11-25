import { Component, computed, inject, input, signal } from '@angular/core';
import { DialogEvent } from '../../../../components/dialog';
import { MindPointSource, MindLinkSource, MindConfirmEvent, MindUpdateEvent } from '../../../../components/mind';
import { IBookRole, IBookRoleRelation } from '../../model';
import { BookService } from '../book.service';
import { form, required } from '@angular/forms/signals';

@Component({
    standalone: false,
    selector: 'app-editor-role-panel',
    templateUrl: './editor-role-panel.component.html',
    styleUrls: ['./editor-role-panel.component.scss'],
})
export class EditorRolePanelComponent {
    private readonly service = inject(BookService);


    public readonly visible = signal(false);
    public readonly targetId = input(0);
    public readonly subOpen = signal(0);
    public readonly linkOpen = signal(false);
    public readonly roleItems = signal<IBookRole[]>([]);
    public readonly linkItems = signal<IBookRoleRelation[]>([]);
    public readonly roleIndex = signal(-1);
    public readonly roleForm = form(signal({
        name: '',
        avatar: '',
        description: '',
        character: '',
        link: '',
        from: '',
        type: 'new'
    }), schemaPath => {
        required(schemaPath.name);
    });
    public readonly goodsForm = form(signal({
        name: '',
        amount: 1,
    }), schemaPath => {
        required(schemaPath.name);
    });
    public readonly skillForm = form(signal({
        name: '',
        level: '',
    }), schemaPath => {
        required(schemaPath.name);
    });
    private booted = false;

    public readonly goodsItems = computed(() => {
        const items = this.roleItems();
        const index = this.roleIndex();
        if (index < 0 || index >= items.length) {
            return [];
        }
        return items[index].goods_items || [];
    });

    public readonly skillItems = computed(() => {
        const items = this.roleItems();
        const index = this.roleIndex();
        if (index < 0 || index >= items.length) {
            return [];
        }
        return items[index].skill_items || [];
    });

    public open() {
        this.visible.set(true);
        this.subOpen.set(0);
        if (this.booted) {
            return;
        }
        this.booted = true;
        this.loadRole();
    } 

    public close() {
        this.visible.set(false);
        this.linkOpen.set(false);
    }

    public toggleLink() {
        this.linkOpen.update(v => !v);
        this.subOpen.set(0);
    }

    public openSubPanel(t: number, i: number) {
        this.subOpen.set(t);
        this.roleIndex.set(i);
    }

    public tapEditGoods(modal: DialogEvent, i = -1) {
        this.goodsForm().value.set(i >= 0 ? {
            name: this.goodsItems()[i].name,
            amount: this.goodsItems()[i].amount
        } : {
            name: '',
            amount: 1,
        });
        modal.open(() => {
            this.roleItems.update(v => {
                const next = v[this.roleIndex()];
                if (i < 0) {
                    next.goods_items.push({...this.goodsForm().value()});
                } else {
                    next.goods_items[i] = {...this.goodsForm().value()};
                }
                return [...v];
            });
        }, () => this.goodsForm().valid());
    }

    public tapRemoveGoods(i: number) {
        this.roleItems.update(v => {
            const next = v[this.roleIndex()];
            next.goods_items.splice(i, 1);
            return [...v];
        });
    }

    public tapEditSkill(modal: DialogEvent, i = -1) {
        this.skillForm().value.set(i >= 0 ? {
            name: this.skillItems()[i].name,
            level: this.skillItems()[i].level,
        } : {
            name: '',
            level: '',
        });
        modal.open(() => {
            this.roleItems.update(v => {
                const next = v[this.roleIndex()];
                if (i < 0) {
                    next.skill_items.push({...this.skillForm().value()});
                } else {
                    next.skill_items[i] = {...this.skillForm().value()};
                }
                return [...v];
            });
        }, () => this.skillForm().valid());
    }

    public tapRemoveSkill(i: number) {
        this.roleItems.update(v => {
            const next = v[this.roleIndex()];
            next.skill_items.splice(i, 1);
            return [...v];
        });
    }

    public tapEditRole(modal: DialogEvent, i: number) {
        const item = this.roleItems()[i];
        this.roleForm().value.set({
            link: '',
            name: item.name,
            avatar: item.avatar,
            description: item.description,
            character: item.character,
            type: 'new',
            from: '',
        });
        modal.open(() => {
            this.service.roleSave({
                book: this.targetId(),
                id: item.id,
                ...this.roleForm().value()
            }).subscribe(res => {
                this.roleItems.update(v => {
                    return v.map(j => {
                        if (j.id === item.id) {
                            return res;
                        }
                        return j;
                    });
                });
            })
        }, '编辑角色');
    }

    public mindFormat(data: IBookRole&IBookRoleRelation) {
        if (data.name) {
            return <MindPointSource>{
                id: data.id || 0,
                text: data.name,
                x: data.x || 0,
                y: data.y || 0,
            };
        }
        return <MindLinkSource>{
            from: data.role_id || 0,
            to: data.role_link || 0,
            text: data.title,
        };
    }

    public onMindConfirm(event: MindConfirmEvent<IBookRole, IBookRoleRelation>, modal: DialogEvent) {
        this.roleForm().value.set({
            link: '',
            name: event.to?.name || '',
            avatar: '',
            description: '',
            character: '',
            from: event.from?.name || '',
            type: event.type,
        });
        modal.open(() => {
            if (event.type === 'new') {
                this.service.roleSave({
                    book: this.targetId(),
                   ...this.roleForm().value(),
                    x: event.point?.x || 0,
                    y: event.point?.y || 0,
                }).subscribe(res => {
                    this.roleItems.update(v => [...v, res]);
                    event.next(res);
                });
                return;
            }
            if (event.type === 'link') {
                this.service.LinkAdd(this.targetId(), event.from!.id, event.to!.id, this.roleForm.link().value()).subscribe(res => {
                    event.next(res);
                });
                return;
            }
            this.service.roleSave({
                book: this.targetId(),
                ...this.roleForm().value(),
                x: event.point?.x || 0,
                y: event.point?.y || 0,
                link_id: event.from?.id,
                link_title: this.roleForm.link().value()
            }).subscribe(res => {
                this.roleItems.update(v => [...v, res]);
                event.next(res, {title: this.roleForm.link().value(), role_id: event.from?.id ?? 0, role_link: res.id});
            });
        }, '添加角色与关系');
    }

    public onMindUpdate(event: MindUpdateEvent<IBookRole>) {
        if (event.type === 'delete') {
            this.service.roleRemove(this.targetId(), event.source.id).subscribe(_ => {});
            return;
        }
        if (event.type === 'move') {
            this.service.roleSave({
                book: this.targetId(), 
                id: event.source.id,
                x: event.point!.x,
                y: event.point!.y
            }).subscribe(_ => {});
        }
    }

    private loadRole() {
        this.service.roleList(this.targetId()).subscribe(res => {
            this.roleItems.set(res.items);
            this.linkItems.set(res.link_items);
        });
    }
}
