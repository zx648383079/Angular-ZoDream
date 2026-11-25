import { Component, inject, signal } from '@angular/core';
import { EChartsCoreOption } from 'echarts/core';
import { TrendService } from '../trend.service';
import { ITrendStatistics, TimeTabItems } from '../model';

@Component({
    standalone: false,
    selector: 'app-trend-home',
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.scss']
})
export class HomeComponent {
    private readonly service = inject(TrendService);


    public readonly trendToggle = signal(false);
    public readonly todayData = signal<any>({});
    public readonly options = signal<EChartsCoreOption|null>(null);
    public readonly wordItems = signal<any[]>([]);
    public readonly sourceItems = signal<any[]>([]);
    public readonly enterItems = signal<any[]>([]);
    public readonly pageItems = signal<any[]>([]);
    public readonly tabItems = TimeTabItems;
    public readonly tabIndex = signal('today');
    public readonly trendData = signal<{
        items: ITrendStatistics[];
        compare_items: ITrendStatistics[];
    }|null>(null);
    public readonly trendIndex = signal(0); 
    public readonly trendCompare = signal(0);

    constructor() {
        this.service.batch({
            today: {}
        }).subscribe(res => {
            this.todayData.set(res.today);
        });
        this.loadTrend();
    }

    public tapTrendIndex(val: number) {
        if (val === this.trendIndex()) {
            return;
        }
        this.trendIndex.set(val);
        this.refreshTrendChart();
    }

    public tapTrendCompare(val: number) {
        this.trendCompare.set(val === this.trendCompare() ? 0 : val);
        this.loadTrend();
    }

    private refreshTrendChart() {
        if (!this.trendData) {
            this.options.set(null);
            return;
        }
        const data = this.trendData()!;
        const next = this.tabItems.filter(i => i.value == this.tabIndex());
        const firstName = next.length > 0 ? next[0].name : '';
        const option = <EChartsCoreOption>{
            tooltip: {
                trigger: 'axis'
            },
            legend: {
                data: [firstName],
                right: 10,
            },
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: data.items.map(item => item.date),
            },
            yAxis: {
                type: 'value',
            },
            series: [
                {
                    name: firstName,
                    type: 'line',
                    animation: false,
                    data: data.items.map(item => {
                        return this.trendIndex() < 1 ? item.pv : item.uv;
                    }),
                },
            ]
        };
        if (this.trendCompare() > 0) {
            const nextName = this.trendCompare() == 1 ? '前一天' : '上周同期';
            (option['legend'] as any).data.push(nextName);
            (option['series'] as any).push({
                name: nextName,
                type: 'line',
                animation: false,
                data: data.compare_items.map(item => {
                    return this.trendIndex() < 1 ? item.pv : item.uv;
                }),
            });
        }
        this.options.set(option);
    }


    public tapTab(val: string) {
        if (val === this.tabIndex()) {
            return;
        }
        if (val !== 'today' && val !== 'yesterday') {
            this.trendCompare.set(0);
        }
        this.tabIndex.set(val);
        this.loadTrend();
    }

    private loadTrend() {
        this.service.trendStatistics(this.tabIndex(), this.trendCompare()).subscribe(res => {
            this.trendData.set(res);
            this.refreshTrendChart();
        });
    }

    public loadWord() {
        this.service.sourceList({
            type: 'keywords',
            start_at: this.tabIndex(),
            per_page: 10
        }).subscribe(res => {
            this.wordItems.set(res.data);
        });
    }

    public loadSource() {
        this.service.sourceList({
            type: 'link',
            start_at: this.tabIndex(),
            per_page: 10
        }).subscribe(res => {
            this.sourceItems.set(res.data);
        });
    }

    public loadEnter() {
        this.service.visitEnterList({
            start_at: this.tabIndex(),
            per_page: 10
        }).subscribe(res => {
            this.enterItems.set(res.data);
        });
    }

    public loadPage() {
        this.service.visitList({
            start_at: this.tabIndex(),
            per_page: 10
        }).subscribe(res => {
            this.pageItems.set(res.data);
        });
    }
}
