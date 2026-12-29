import { Component, Host, State, h } from '@stencil/core';
import storiesData from '../../data/stories.json';

type StorySize = '1-10' | '11-50' | '51+';
type StoryFilter = StorySize | 'all';

interface Story {
  id: string;
  company: string;
  size: StorySize;
  sizeLabel: string;
  industry: string;
  quote: string;
  metricValue: string;
  metricLabel: string;
  role: string;
}

const STORIES = storiesData as Story[];

const FILTERS: Array<{ id: StoryFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: '1-10', label: '1–10 人' },
  { id: '11-50', label: '11–50 人' },
  { id: '51+', label: '51+ 人' },
];

@Component({ tag: 'lp-stories', styleUrl: 'lp-stories.css', shadow: false })
export class LpStories {
  @State() filter: StoryFilter = 'all';

  private countFor(filter: StoryFilter): number {
    return filter === 'all' ? STORIES.length : STORIES.filter((story) => story.size === filter).length;
  }

  private visibleStories(): Story[] {
    return this.filter === 'all' ? STORIES : STORIES.filter((story) => story.size === this.filter);
  }

  render() {
    const visible = this.visibleStories();
    return (
      <Host>
        <section id="stories" class="section stories-wrap" aria-labelledby="stories-title">
          <div class="container">
            <div class="section-head">
              <p class="eyebrow">客户故事</p>
              <h2 class="section-title" id="stories-title">小团队也在用 Lapwing 赢得信任</h2>
              <p class="section-lead">以下公司与数字均为虚构，用于演示筛选交互。</p>
            </div>
            <div class="filter-bar">
              <div class="filter-chips" role="group" aria-label="按团队规模筛选案例" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {FILTERS.map((option) => (
                  <button
                    type="button"
                    class="chip"
                    data-filter={option.id}
                    aria-pressed={this.filter === option.id ? 'true' : 'false'}
                    onClick={() => { this.filter = option.id; }}
                  >
                    {option.label} {this.countFor(option.id)}
                  </button>
                ))}
              </div>
              <p class="filter-count" aria-live="polite" aria-atomic="true" data-testid="stories-count">
                显示 {visible.length} / {STORIES.length}
              </p>
            </div>
            <div class="story-grid">
              {visible.map((story) => (
                <article class="story-card" data-story-id={story.id} data-size={story.size}>
                  <div class="story-head">
                    <h3>{story.company}</h3>
                    <p class="story-meta">{story.sizeLabel} · {story.industry}</p>
                  </div>
                  <blockquote class="story-quote">「{story.quote}」</blockquote>
                  <p class="story-metric">
                    <strong>{story.metricValue}</strong>
                    <span>{story.metricLabel}</span>
                  </p>
                  <p class="story-role">{story.role}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Host>
    );
  }
}
