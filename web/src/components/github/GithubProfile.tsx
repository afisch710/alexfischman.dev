import React from 'react';
import githubProfileData from '@/data/github-profile.json';
import Stats from '@/components/af/Stats';

interface GitHubProfileData {
    contributionCalendar: { counts: number[] };
    commitContributions: number;
    issueContributions: number;
    prContributions: number;
    prReviewContributions: number;
}

const n = (v: number) => v.toLocaleString('en-US');

// About's "How I build" evidence: the year's total (summed the way Home's calendar sums it, so the two pages agree), who
// the contributions come from, the four counts and where they come from.
export default function GithubProfile() {
    const data = githubProfileData as GitHubProfileData;
    const total = data.contributionCalendar.counts.reduce((a, c) => a + c, 0);

    return (
        <>
            <p className="af-body">
                That is how one person shows up as {n(total)} contributions on GitHub in a year. Agents work under my account, so their commits and pull requests are counted as mine. My part is deciding what to build and approving each plan before any code exists.
            </p>
            <Stats
                stats={[
                    { value: n(data.commitContributions), label: 'commits' },
                    { value: n(data.prContributions), label: 'pull requests' },
                    { value: n(data.prReviewContributions), label: 'reviews' },
                    { value: n(data.issueContributions), label: 'issues' },
                ]}
            />
            <p className="af-note">From GitHub, for the last twelve months, private repositories included. My Microsoft work isn&apos;t in these numbers.</p>
        </>
    );
}
