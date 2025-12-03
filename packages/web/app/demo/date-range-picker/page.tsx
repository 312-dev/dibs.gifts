'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  DateRangePicker,
  Label,
} from '@/shared/ui';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { useState } from 'react';
import { format } from 'date-fns';

export default function DateRangePickerDemoPage() {
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const [singleDate, setSingleDate] = useState<Date | null>(null);
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);

  if (!session) return null;

  return (
    <AppLayout user={session.user!}>
      <PageContainer size="md">
        <PageHeader
          title="Date Range Picker Demo"
          description="Test the DateRangePicker component with checkbox toggle"
        />

        <div className="grid gap-6 md:grid-cols-2">
          {/* Example 1: Default (Single Date) */}
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-xl">Default Usage</CardTitle>
              <CardDescription>
                Single date picker with optional range mode
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10 space-y-4 p-0">
              <div>
                <Label>Event Date</Label>
                <DateRangePicker
                  value={singleDate}
                  rangeValue={dateRange}
                  onChange={setSingleDate}
                  onRangeChange={setDateRange}
                  placeholder="Select event date"
                  rangePlaceholder="Select date range"
                  rangeLabel="Select date range"
                />
              </div>

              {/* Display selected values */}
              <div className="rounded-lg bg-base-200 p-4">
                <p className="text-sm font-semibold">Selected Value:</p>
                {singleDate && !dateRange[0] && (
                  <p className="text-sm text-base-content/60">
                    Single Date: {format(singleDate, 'MMMM d, yyyy')}
                  </p>
                )}
                {dateRange[0] && (
                  <div className="text-sm text-base-content/60">
                    <p>Start: {dateRange[0] ? format(dateRange[0], 'MMMM d, yyyy') : 'Not set'}</p>
                    <p>End: {dateRange[1] ? format(dateRange[1], 'MMMM d, yyyy') : 'Not set'}</p>
                  </div>
                )}
                {!singleDate && !dateRange[0] && (
                  <p className="text-sm text-base-content/60">No date selected</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Example 2: Range Mode Default */}
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-xl">Default Range Mode</CardTitle>
              <CardDescription>
                Starts with range mode enabled by default
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10 space-y-4 p-0">
              <div>
                <Label>Event Duration</Label>
                <DateRangePicker
                  value={singleDate}
                  rangeValue={dateRange}
                  onChange={setSingleDate}
                  onRangeChange={setDateRange}
                  placeholder="Select event date"
                  rangePlaceholder="Select start and end dates"
                  rangeLabel="Enable date range"
                  defaultRangeMode={true}
                />
              </div>
            </CardContent>
          </Card>

          {/* Example 3: Custom Labels */}
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-xl">Custom Configuration</CardTitle>
              <CardDescription>
                Custom labels and non-clearable
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10 space-y-4 p-0">
              <div>
                <Label>Trip Dates</Label>
                <DateRangePicker
                  value={singleDate}
                  rangeValue={dateRange}
                  onChange={setSingleDate}
                  onRangeChange={setDateRange}
                  placeholder="Select departure date"
                  rangePlaceholder="Select trip duration"
                  rangeLabel="Multi-day trip"
                  clearable={false}
                  valueFormat="MMM dd, yyyy"
                />
              </div>
            </CardContent>
          </Card>

          {/* Example 4: Disabled State */}
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-xl">Disabled State</CardTitle>
              <CardDescription>
                Component in disabled state
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10 space-y-4 p-0">
              <div>
                <Label>Locked Date</Label>
                <DateRangePicker
                  value={new Date()}
                  rangeValue={dateRange}
                  onChange={setSingleDate}
                  onRangeChange={setDateRange}
                  disabled={true}
                  rangeLabel="Enable range selection"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </AppLayout>
  );
}
