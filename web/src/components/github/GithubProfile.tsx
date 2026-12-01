import React from 'react';
import githubProfileData from '@/data/github-profile.json';
import Stats from '@/components/af/Stats';

interface GitHubProfileData {
    totalContributions: number;
    monthlyContributions: Record<string, number>;
    commitContributions: number;
    issueContributions: number;
    prContributions: number;
    prReviewContributions: number;
    reposContributedToCount: number;
    languageCount: Record<string, number>;
}

const approvedLanguages = ['Java', 'JavaScript', 'CSS', 'HTML', 'TypeScript', 'Shell', 'Python', 'Lua', 'Dockerfile', 'Swift'];

const month = (key: string, style: 'short' | 'long' = 'short') =>
    new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: style, year: 'numeric', timeZone: 'UTC' });

const n = (v: number) => v.toLocaleString('en-US');

// GitHub activity for the last twelve months: a column chart, its numbers, the counts and the languages.
export default function GithubProfile() {
    const data = githubProfileData as GitHubProfileData;
    const months = Object.entries(data.monthlyContributions).slice(-12);
    const max = Math.max(...months.map(([, c]) => c), 1);
    const step = 10 ** Math.floor(Math.log10(max / 4));
    const tick = [1, 2, 2.5, 5, 10].map((m) => m * step).find((s) => s * 4 >= max) ?? max / 4;
    const top = tick * 4;
    const peak = months.reduce((p, m) => (m[1] > p[1] ? m : p), months[0]);

    const totalBytes = approvedLanguages.reduce((sum, l) => sum + (data.languageCount[l] || 0), 0);
    const languages = approvedLanguages
        .map((l) => ({ l, pct: totalBytes ? Math.round(((data.languageCount[l] || 0) / totalBytes) * 100) : 0 }))
        .filter((x) => x.pct > 0)
        .sort((a, b) => b.pct - a.pct);

    const first = months[0]?.[0];
    const last = months[months.length - 1]?.[0];

    return (
        <>
            <p className="af-body">
                {n(data.totalContributions)} contributions on GitHub in the last year, counting private repositories. Microsoft work is not included.
            </p>
            {months.length > 0 && (
                <figure className="af-chart">
                    <p className="af-chart-title">Contributions per month <span>{month(first)} to {month(last)}</span></p>
                    <div
                        className="af-chart-plot af-cols"
                        style={{ '--n': months.length } as React.CSSProperties}
                        role="img"
                        aria-label={`GitHub contributions per month, ${month(first, 'long')} to ${month(last, 'long')}. The most was ${n(peak[1])} in ${month(peak[0], 'long')}.`}
                    >
                        <div className="af-cols-y" aria-hidden="true">
                            {[4, 3, 2, 1, 0].map((k) => <span key={k}>{n(tick * k)}</span>)}
                        </div>
                        <ol className="af-cols-bars">
                            {months.map(([key, count]) => (
                                <li
                                    key={key}
                                    className="af-c-p1"
                                    style={{ '--v': (count / top).toFixed(3) } as React.CSSProperties}
                                    title={`${month(key)}: ${n(count)}`}
                                >
                                    {key === peak[0] && <b>{n(count)}</b>}
                                </li>
                            ))}
                        </ol>
                        <div className="af-cols-x" aria-hidden="true">
                            {months.map(([key], i) => (i % 3 === 0 || i === months.length - 1) && (
                                <span key={key} className={i % 6 === 0 || i === months.length - 1 ? undefined : 'af-cols-opt'} style={{ gridColumn: i + 1 }}>
                                    {new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}
                                </span>
                            ))}
                        </div>
                    </div>
                    <details className="af-data">
                        <summary>Show the numbers</summary>
                        <div className="af-data-scroll">
                            <table>
                                <thead><tr><th>Month</th><th>Contributions</th></tr></thead>
                                <tbody>
                                    {months.map(([key, count]) => <tr key={key}><td>{month(key)}</td><td>{n(count)}</td></tr>)}
                                </tbody>
                            </table>
                        </div>
                    </details>
                </figure>
            )}
            <Stats
                stats={[
                    { value: n(data.commitContributions), label: 'commits' },
                    { value: n(data.prContributions), label: 'pull requests' },
                    { value: n(data.prReviewContributions), label: 'reviews' },
                    { value: n(data.issueContributions), label: 'issues' },
                ]}
            />
            {languages.length > 0 && (
                <p className="af-note">Languages: {languages.map((x) => `${x.l} ${x.pct}%`).join(', ')}.</p>
            )}
        </>
    );
}
