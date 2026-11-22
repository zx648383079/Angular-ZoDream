import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { IDataOne, IPage } from '../../theme/models/page';
import { INote, INoteTopic } from './model';

@Injectable({
  providedIn: 'root'
})
export class NoteService {
    private readonly http = inject(HttpClient);


    public getList(params: any) {
        return this.http.get<IPage<INote>>('note', {
            params
        });
    }

    public get(id: any) {
        return this.http.get<INote>('note/home/detail', {
            params: {id}
        });
    }

    public save(data: any) {
        return this.http.post<INote>('note/home/save', data);
    }

    public remove(id: any) {
        return this.http.delete<IDataOne<boolean>>('note/home/delete', {
            params: {id}
        });
    }

    public topicList(params: any) {
        return this.http.get<IPage<INoteTopic>>('note/topic', {
            params
        });
    }

    public topic(id: any) {
        return this.http.get<INoteTopic>('note/topic', {
            params: {id}
        });
    }

    public topicSave(data: any) {
        return this.http.post<INoteTopic>('note/topic/save', data);
    }

    public topicRemove(id: any) {
        return this.http.delete<IDataOne<boolean>>('note/topic/delete', {
            params: {id}
        });
    }

    public topicBatchSave(data: any) {
        return this.http.post<IDataOne<boolean>>('note/topic/batch_save', data);
    }
}
