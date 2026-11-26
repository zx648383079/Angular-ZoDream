import { IItem } from '../../theme/models/seo';
import { IUser } from '../../theme/models/user';

export const ChapterTypeItems: IItem[] = [
    {name: '公众章节', value: 0},
    {name: '收费章节', value: 1},
    {name: '卷', value: 9},
];

export const ClassifyTypeItems: IItem[] = [
    {name: '无分级', value: 0},
    {name: '成人级', value: 18},
];

export interface ICategory {
    id: number;
    name: string;
    book_count?: number;
    thumb?: string;
}

export interface IAuthor {
    id: number;
    name: string;
    book_count?: number;
    avatar?: string;
    description?: string;
    status?: number;
}

export interface IBook {
    id: number;
    name?: string;
    source?: string;
    cat_id?: number;
    author_id?: number;
    cover?: string;
    description?: string;
    size?: number;
    click_count?: number;
    classify?: number;
    status?: number;
    status_label?: string;
    chapter_count?: number;
    over_at?: number;
    updated_at?: string;
    category?: ICategory;
    author?: IAuthor;
    last_chapter?: IChapter;
    first_chapter?: IChapter;
    on_shelf?: boolean;
    chapters?: IChapter[];
}

export interface IChapter {
    id: number;
    title?: string;
    size?: number;
    type: number;
    content: string;
    price?: number;
    source?: string;
    position?: number;
    book_id?: number;
    previous?: IChapter;
    next?: IChapter;
    created_at: string;
    parent_id?: number;
    children?: IChapter[];
    expanded?: boolean;
    is_bought?: boolean;
}

export interface IBookList {
    user?: IUser;
    items: IBookListItem[];
    id: number;
    user_id: number;
    title: string;
    description: string;
    book_count: number;
    click_count: number;
    collect_count: number;
    created_at: string;
    updated_at: string;
    is_collected: boolean;
}

export interface IBookListItem {
    book?: IBook;
    id?: number;
    list_id?: number;
    book_id: number;
    remark: string;
    star: number;
    agree_count?: number;
    disagree_count?: number;
    is_agree?: number;
    on_shelf?: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface IBookRecord extends IBook {
    author_name: string;
    read_at: number;
    book?: IBook,
    chapter?: IChapter;
    chapter_id: number;
    book_id: number;
    process: number;
}

export interface IAuthorProfile extends IAuthor {
    book_count: number;
    word_count: number;
    collect_count: number;
}

export interface IBookRole {
    id: number;
    name: string;
    avatar: string;
    description: string;
    keywords: string;
    content: string;
    properties: string;
    x: number;
    y: number;
    goods_items: {
        name: string;
        amount: number;
    }[];
    skill_items: {
        name: string;
        level: string;
    }[];
}

export interface IBookRoleRelation {
    role_id: number;
    title: string;
    role_link: number;
}

export interface IBookEvent {
    id: number;
    name: string;
    description: string;
    content: string;
    start_at: string;
    end_at: string;
    items?: IBookEventNode[];
}

export interface IBookEventNode {
    time: string;
    content: string;
}

export interface IBookMap {
    id: number;
    name: string;
}

export interface IBookRule {
    id: number;
    name: string;
    content: string;
}

export interface IBookSpiderItem {
    name: string;
    author: string;
    description: string;
    last_chapter: string;
    size: number;
}