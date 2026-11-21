import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { NoteComponent } from './note.component';
import { TopicComponent } from './topic/topic.component';

const routes: Routes = [
    { path: 'topic/:id', component: TopicComponent },
    { path: '', component: NoteComponent },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class NoteRoutingModule { }

export const noteRoutingComponents = [
    NoteComponent, TopicComponent
];
