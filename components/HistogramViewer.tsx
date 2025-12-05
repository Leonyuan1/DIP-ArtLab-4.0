import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { HistogramData, HistogramPoint } from '../types';

interface HistogramViewerProps {
  data: HistogramData | null;
  channel: 'rgb' | 'l';
}

export const HistogramViewer: React.FC<HistogramViewerProps> = ({ data, channel }) => {
  const chartData = useMemo(() => {
    if (!data) return [];
    
    // Transform raw arrays into Recharts friendly format
    const points: HistogramPoint[] = [];
    for (let i = 0; i < 256; i += 4) { // Sampling every 4th bin to reduce DOM load
      // Sum the 4 bins for a rougher but faster visual
      let val = 0;
      if (channel === 'l') {
        val = data.l[i] + data.l[i+1] + data.l[i+2] + data.l[i+3];
      } else {
         // If RGB mode, we might just show Luminance or specific channel. 
         // For simplicity in this demo, let's show Luminance primarily or max of channels.
         val = Math.max(
           data.r[i], data.g[i], data.b[i]
         );
      }
      points.push({ value: i, count: val });
    }
    return points;
  }, [data, channel]);

  if (!data) return <div className="h-full flex items-center justify-center text-gray-500 text-xs">No Data</div>;

  return (
    <div className="w-full h-32 md:h-40 bg-gray-900/50 rounded-lg p-2 border border-gray-700 backdrop-blur-sm">
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
          {channel === 'l' ? 'Intensity Histogram' : 'RGB Max Histogram'}
        </span>
      </div>
      <div className="h-full w-full -ml-4">
        <ResponsiveContainer width="100%" height="85%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="value" hide />
            <YAxis hide />
            <Tooltip 
              contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', fontSize: '12px' }}
              itemStyle={{ color: '#22d3ee' }}
              labelStyle={{ color: '#9ca3af' }}
            />
            <Area 
              type="monotone" 
              dataKey="count" 
              stroke="#22d3ee" 
              fillOpacity={1} 
              fill="url(#colorCount)" 
              isAnimationActive={false} // Disable animation for real-time feel
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};