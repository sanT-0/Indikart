import { Badge } from '@indikart/ui'
import { requireArea, requireDashboard } from '@/lib/session'
import { date, money } from '@/lib/format'

export const metadata = { title: 'Vendors' }

export default async function VendorsPage() {
  await requireArea('vendors')
  const { stats, recent_vendors } = await requireDashboard()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vendors</h1>
        <p className="mt-1 text-sm text-muted-foreground">{stats.active_vendors} active vendors.</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-4 font-medium">Vendor</th>
              <th className="p-4 font-medium">KYC</th>
              <th className="p-4 font-medium">Commission</th>
              <th className="p-4 font-medium">Fulfillment</th>
              <th className="p-4 font-medium">Products</th>
              <th className="p-4 font-medium">Orders</th>
              <th className="p-4 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {recent_vendors.map((vendor) => (
              <tr key={vendor.id}>
                <td className="p-4 font-medium">{vendor.company_name}</td>
                <td className="p-4">
                  <Badge variant={vendor.kyc_status === 'verified' ? 'success' : 'warning'}>
                    {vendor.kyc_status}
                  </Badge>
                </td>
                <td className="p-4">{vendor.commission_rate}%</td>
                <td className="p-4">{vendor.fulfillment_type.replace('_', ' ')}</td>
                <td className="p-4">{vendor.products_count}</td>
                <td className="p-4">{vendor.orders_count}</td>
                <td className="p-4 whitespace-nowrap">{date(vendor.created_at)}</td>
              </tr>
            ))}
            {recent_vendors.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">No vendors yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}