import React, { useEffect, useState } from 'react';
import { Card } from '../components/ui/Card';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { fetchAnalytics, fetchGrievances } from '../lib/api';
import { AnalyticsSummary, Grievance } from '../types';

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchAnalytics(), fetchGrievances()])
      .then(([a, g]) => {
        setAnalytics(a);
        setGrievances(g);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const chartData = analytics?.trend7Days?.length ? analytics.trend7Days : [];

  return (
    <div className="space-y-stack-md">
      <div>
        <h2 className="font-headline-lg text-headline-lg text-primary">Service Recovery & Operational Analytics</h2>
        <p className="text-sm text-on-surface-variant">
          Database-driven grievance statistics, SLA adherence, and departmental workload distribution.
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
        <Card className="p-stack-md border-outline-variant shadow-none">
          <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest block mb-1">
            Total Tickets
          </span>
          <span className="font-display-lg text-display-lg text-primary">{analytics?.totalRequests || 0}</span>
          <div className="text-xs text-on-surface-variant mt-1">Recorded across property</div>
        </Card>

        <Card className="p-stack-md border-outline-variant shadow-none">
          <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest block mb-1">
            SLA Compliance Rate
          </span>
          <span className="font-display-lg text-display-lg text-emerald-800 dark:text-emerald-300">
            {analytics?.slaComplianceRate || 100}%
          </span>
          <div className="text-xs text-on-surface-variant mt-1">Within target resolution window</div>
        </Card>

        <Card className="p-stack-md border-outline-variant shadow-none">
          <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest block mb-1">
            Avg. Resolution Time
          </span>
          <span className="font-display-lg text-display-lg text-primary">
            {analytics?.avgResponseMinutes || 14}m
          </span>
          <div className="text-xs text-on-surface-variant mt-1">First response dispatch</div>
        </Card>

        <Card className="p-stack-md border-outline-variant shadow-none">
          <span className="font-label-caps text-label-caps text-error uppercase tracking-widest block mb-1">
            SLA Breaches
          </span>
          <span className="font-display-lg text-display-lg text-error">
            {analytics?.slaBreaches || 0}
          </span>
          <div className="text-xs text-on-surface-variant mt-1">Tickets exceeding SLA time</div>
        </Card>
      </div>

      {/* Chart Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
        {/* 7-day trend */}
        <Card className="p-stack-md border-outline-variant shadow-none">
          <h3 className="font-label-caps text-label-caps text-primary uppercase tracking-widest mb-2">
            7-Day Request Volume
          </h3>
          <p className="text-xs text-on-surface-variant mb-4">Daily volume aggregated from live grievance records.</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis 
                  dataKey="name" 
                  axisLine={{ stroke: 'var(--color-outline-variant)' }} 
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--color-on-surface-variant)' }}
                />
                <YAxis 
                  axisLine={{ stroke: 'var(--color-outline-variant)' }}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--color-on-surface-variant)' }}
                  allowDecimals={false}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                  contentStyle={{ backgroundColor: 'var(--color-surface-container-highest)', border: '1px solid var(--color-outline-variant)', borderRadius: '6px', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#c89d5c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Department Distribution */}
        <Card className="p-stack-md border-outline-variant shadow-none">
          <h3 className="font-label-caps text-label-caps text-primary uppercase tracking-widest mb-2">
            Department Workload Breakdown
          </h3>
          <p className="text-xs text-on-surface-variant mb-4">Distribution of complaints across operational units.</p>
          <div className="space-y-4 pt-2">
            {analytics?.departmentDistribution?.map((dept, i) => (
              <div key={dept.name}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-primary">{dept.name}</span>
                  <span className="font-mono text-on-surface-variant">{dept.count} cases ({dept.percentage}%)</span>
                </div>
                <div className="w-full bg-surface-variant h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-primary h-full rounded-full transition-all duration-300"
                    style={{ width: `${dept.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Operational Root Cause & Recommendations */}
      <Card className="p-stack-md border-outline-variant shadow-none bg-surface-container-lowest">
        <div className="flex items-center gap-2 text-secondary mb-2">
          <span className="material-symbols-outlined text-[20px]">psychology</span>
          <span className="font-label-caps text-label-caps uppercase tracking-widest">Operational Intelligence Summary</span>
        </div>
        <h4 className="font-title-lg text-primary text-[18px] mb-2">{analytics?.operationalInsight?.headline}</h4>
        <p className="text-sm text-on-surface-variant mb-4">{analytics?.operationalInsight?.detail}</p>
        <div className="p-3 bg-surface-container-low rounded border border-outline-variant text-xs text-primary flex items-start gap-2">
          <span className="material-symbols-outlined text-champagne text-[18px]">verified</span>
          <div>
            <strong className="block text-primary font-semibold">Recommended Operational Protocol</strong>
            <span>{analytics?.operationalInsight?.recommendedAction}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
