import { Entity, PrimaryKey, Property, Enum, Unique } from "@mikro-orm/core"
import { MedusaModel } from "@medusajs/modules-sdk"

@Entity({ tableName: "product_export_compliance" })
export class ProductExportCompliance extends MedusaModel {
  @Property({ unique: true })
  product_id!: string

  @Property({ default: true })
  is_exportable: boolean = true

  @Property()
  hs_code!: string

  @Property({ default: "IN" })
  origin_country: string = "IN"

  @Property({ nullable: true })
  manufacturer?: string

  @Property({ type: "jsonb", nullable: true })
  certifications?: string[]

  @Property({ default: false })
  requires_license: boolean = false

  @Property({ nullable: true })
  license_type?: string

  @Property({ nullable: true })
  license_number?: string

  @Property({ nullable: true })
  license_expiry?: Date

  @Property({ type: "jsonb", nullable: true })
  restricted_countries?: string[]

  @Property({ type: "jsonb", nullable: true })
  restricted_ports?: string[]

  @Property({ type: "decimal", precision: 5, scale: 2, default: 0 })
  export_price_adjustment: number = 0

  @Property({ nullable: true })
  export_brand_name?: string
}

@Entity({ tableName: "product_domestic_compliance" })
export class ProductDomesticCompliance extends MedusaModel {
  @Property({ unique: true })
  product_id!: string

  @Property({ default: true })
  is_domestic: boolean = true

  @Property()
  hsn_code!: string

  @Property({ type: "decimal", precision: 5, scale: 2 })
  gst_rate!: number

  @Property({ default: false })
  is_exempt: boolean = false

  @Property({ nullable: true })
  exemption_notification?: string

  @Property({ nullable: true })
  fssai_license?: string

  @Property({ nullable: true })
  ayush_license?: string

  @Property({ type: "decimal", precision: 5, scale: 2, default: 0 })
  domestic_price_adjustment: number = 0
}
