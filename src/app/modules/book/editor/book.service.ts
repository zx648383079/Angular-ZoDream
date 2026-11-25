import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { IPage, IDataOne, IData } from '../../../theme/models/page';
import { IBook, IChapter, IBookRole, IBookRoleRelation, IBookEvent, IBookMap, IBookRule } from '../model';

@Injectable()
export class BookService {
    private readonly http = inject(HttpClient);


    public selfBookList(params: any) {
        return this.http.get<IPage<IBook>>('book/member/book', {params});
    }

    public selfBook(id: any) {
        return this.http.get<IBook>('book/member/book/detail', {params: {id}});
    }

    public selfSaveBook(data: any) {
        return this.http.post<IBook>('book/member/book/save', data);
    }

    public selfOverBook(id: any) {
        return this.http.put<IBook>('book/member/book/over', {id});
    }

    public selfChapter(id: any) {
        return this.http.get<IChapter>('book/member/book/chapter_detail', {params: {id}});
    }

    public selfSaveChapter(data: any) {
        return this.http.post<IChapter>('book/member/book/chapter_save', data);
    }

    public selfMoveChapter(data: any) {
        return this.http.post<IDataOne<boolean>>('book/member/book/move', data);
    }

    public selfRefreshPosition(id: number) {
        return this.http.post<IDataOne<boolean>>('book/member/book/refresh', {id});
    }

    public selfRemoveChapter(id: any) {
        return this.http.delete<IDataOne<boolean>>('book/member/book/chapter_delete', {params: {id}});
    }

    public roleList(book: string|number) {
        return this.http.get<{
            items: IBookRole[];
            link_items: IBookRoleRelation[];
        }>('book/member/book/role', {params: {book}});
    }

    public roleSave(data: any) {
        return this.http.post<IBookRole>('book/member/book/role_save', data);
    }

    public roleRemove(book: string|number, id: any) {
        return this.http.delete<IDataOne<boolean>>('book/member/book/role_delete', {params: {id, book}});
    }

    public LinkAdd(book: string|number, from: number, to: number, title = '') {
        return this.http.post<IBookRoleRelation>('book/member/book/link_add', {
            from, to, title, book
        });
    }

    public linkRemove(book: string|number, from: number, to: number) {
        return this.http.delete<IDataOne<boolean>>('book/member/book/link_delete', {params: {book, from, to}});
    }

    public eventList(params: any) {
        return this.http.get<IPage<IBookEvent>>('book/member/book/event', {params});
    }

    public eventSave(data: any) {
        return this.http.post<IBookEvent>('book/member/book/event_save', data);
    }

    public eventRemove(book: string|number, id: any) {
        return this.http.delete<IDataOne<boolean>>('book/member/book/event_delete', {params: {id, book}});
    }

    public ruleList(params: any) {
        return this.http.get<IPage<IBookRule>>('book/member/book/rule', {params});
    }

    public ruleSave(data: any) {
        return this.http.post<IBookRule>('book/member/book/rule_save', data);
    }

    public ruleRemove(book: string|number, id: any) {
        return this.http.delete<IDataOne<boolean>>('book/member/book/rule_delete', {params: {id, book}});
    }

    public mapList(book: string|number) {
        return this.http.get<IData<IBookMap>>('book/member/book/map', {params: {book}});
    }

    public mapSave(data: any) {
        return this.http.post<IBookRole>('book/member/book/map_save', data);
    }

}
