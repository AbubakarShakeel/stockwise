import { Database, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Select } from '../../components/common/Select';
import { ENV } from '../../config/env';
import { useStore } from '../../context/StoreContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { stockwiseService } from '../../services/api/stockwiseService';

export function AdminSettingsPage() {
  const { dataVersion, notifyDataChange, addToast } = useStore();
  const { data: settings, loading } = useAsyncData(
    () => stockwiseService.getSettings(),
    [dataVersion]
  );

  const [form, setForm] = useState({
    storeName: 'STOCKWISE',
    defaultLowStockThreshold: 5,
    concurrencyStrategy: 'pessimistic',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        storeName: settings.storeName || 'STOCKWISE',
        defaultLowStockThreshold: settings.defaultLowStockThreshold ?? 5,
        concurrencyStrategy: settings.concurrencyStrategy || 'pessimistic',
      });
    }
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await stockwiseService.updateSettings({
        storeName: form.storeName,
        defaultLowStockThreshold: Number(form.defaultLowStockThreshold),
        concurrencyStrategy: form.concurrencyStrategy,
      });
      notifyDataChange();
      addToast({
        title: 'Settings Saved',
        message: 'Platform settings updated in PostgreSQL.',
        variant: 'success',
      });
    } catch (err) {
      addToast({ title: 'Error', message: err.message, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading settings..." />;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Platform Settings</h2>
        <p className="text-sm text-slate-500">
          Configure store inventory defaults and inspect PostgreSQL API connection status.
        </p>
      </div>

      <Alert variant="info" title="PostgreSQL Backend Connection">
        Connected via Express REST API at <code className="font-mono">{ENV.API_BASE_URL}</code>.
        Database credentials are managed in <code className="font-mono">server/.env</code>.
      </Alert>

      <Card>
        <CardHeader
          title="General Store &amp; Inventory Settings"
          action={
            <Badge variant="success">
              <Database className="h-3 w-3" />
              PostgreSQL
            </Badge>
          }
        />
        <CardBody>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Application Name"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              />
              <Input
                label="Default Low Stock Threshold"
                type="number"
                min="1"
                value={form.defaultLowStockThreshold}
                onChange={(e) =>
                  setForm({ ...form, defaultLowStockThreshold: e.target.value })
                }
              />
            </div>

            <Select
              label="Default Concurrency Control Strategy"
              value={form.concurrencyStrategy}
              onChange={(e) => setForm({ ...form, concurrencyStrategy: e.target.value })}
              options={[
                { value: 'pessimistic', label: 'Pessimistic Row-Level Locking' },
                { value: 'optimistic', label: 'Optimistic Concurrency Control' },
                { value: 'serializable', label: 'Serializable Isolation' },
                { value: 'read_committed', label: 'Read Committed' },
              ]}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" />
                Save Settings
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
