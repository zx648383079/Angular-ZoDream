import { IPageEditItem } from '../../theme/models/page';
import { IUser } from '../../theme/models/user';

export interface INote extends IPageEditItem {
    id: number;
    content: string;
    extra_rule: string;
    user_id: number;
    topic_id: number;
    properties: string;
    status: number;
    updated_at: number;
    created_at: string;
    user: IUser;
    editable: boolean;
    html?: any;
    topic?: INoteTopic;

    styles?: {
        x: number;
        y: number;
    };
}

export interface INoteTopic {
    id: number;
    title: string;
    description: string;
    status: number;
    is_editable: boolean;
    data?: INote[];
    user?: IUser;
}