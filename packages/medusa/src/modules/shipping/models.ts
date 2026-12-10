import { Entity, PrimaryKey, Property, ManyToOne, OneToMany, Cascade, Enum, Index } from "@mikro-orm/core"
import { MedusaModel, Collection } from "@medusajs/modules-sdk"

export enum ShippingProvider {
  SHIPROCKET = "shiprocket",
  CLICKPOST = "clickpost",
  DHL = "dhl",
  FEDEX = "fedex",
  INDIAPOST = "indiapost",
  SELF = "self",
}

export enum ServiceLevel {
  EXPRESS = "express",
  STANDARD = "standard",
  ECONOMY = "economy",
}

export enum ShipmentStatus {
  PENDING = "pending",
  PICKUP_SCHEDULED = "pickup_scheduled",
  PICKED_UP = "picked_up",
  IN_TRANSIT = "in_transit",
  OUT_FOR_DELIVERY = "out_for_delivery",
  DELIVERED = "delivered",
  FAILED = "failed",
  RETURNED = "returned",
  CANCELLED = "cancelled",
}

@Entity({ tableName: "shipping_profile" })
export class ShippingProfile extends MedusaModel {
  @Property()
  name!: string

  @Enum(() => ShippingProvider)
  type: ShippingProvider = ShippingProvider.SELF

  @OneToMany(() => ShippingZone, (zone) => zone.profile, { cascade: [Cascade.ALL] })
  zones = new Collection<ShippingZone>(this)

  @Property({ nullable: true })
  vendor_id?: string

  @Property({ default: true })
  is_active: boolean = true
}

@Entity({ tableName: "shipping_zone" })
export class ShippingZone extends MedusaModel {
  @ManyToOne(() => ShippingProfile, { onDelete: "CASCADE" })
  profile!: ShippingProfile

  @Property()
  name!: string

  @Property({ type: "jsonb" })
  countries!: string[]

  @OneToMany(() => ShippingMethod, (method) => method.zone, { cascade: [Cascade.ALL] })
  methods = new Collection<ShippingMethod>(this)
}

@Entity({ tableName: "shipping_method" })
export class ShippingMethod extends MedusaModel {
  @ManyToOne(() => ShippingZone, { onDelete: "CASCADE" })
  zone!: ShippingZone

  @Property()
  name!: string

  @Enum(() => ShippingProvider)
  provider!: ShippingProvider

  @Enum(() => ServiceLevel)
  service_level!: ServiceLevel

  @Property()
  estimated_days_min!: number

  @Property()
  estimated_days_max!: number

  @Property({ nullable: true })
  provider_service_code?: string

  @Property({ default: true })
  is_active: boolean = true

  @OneToMany(() => ShippingRate, (rate) => rate.method, { cascade: [Cascade.ALL] })
  rates = new Collection<ShippingRate>(this)
}

@Entity({ tableName: "shipping_rate" })
export class ShippingRate extends MedusaModel {
  @ManyToOne(() => ShippingMethod, { onDelete: "CASCADE" })
  method!: ShippingMethod

  @Property({ type: "decimal", precision: 10, scale: 2 })
  min_weight_kg!: number

  @Property({ type: "decimal", precision: 10, scale: 2, nullable: true })
  max_weight_kg?: number

  @Property({ type: "decimal", precision: 10, scale: 2 })
  base_rate!: number

  @Property({ type: "decimal", precision: 10, scale: 2, default: 0 })
  additional_per_kg: number = 0

  @Property({ type: "decimal", precision: 10, scale: 2, default: 0 })
  cod_charge: number = 0

  @Property({ type: "decimal", precision: 10, scale: 2, default: 0 })
  fuel_surcharge_pct: number = 0

  @Property({ type: "decimal", precision: 10, scale: 2, default: 0 })
  gst_rate: number = 18

  @Property({ default: "INR" })
  currency_code: string = "INR"
}

@Entity({ tableName: "shipment" })
export class Shipment extends MedusaModel {
  @Property()
  order_id!: string

  @Property({ nullable: true })
  vendor_id?: string

  @Property()
  shipping_method_id!: string

  @Property()
  shipping_address!: string

  @Property({ nullable: true })
  pickup_address?: string

  @Property()
  tracking_number!: string

  @Property()
  tracking_url!: string

  @Enum(() => ShipmentStatus)
  status: ShipmentStatus = ShipmentStatus.PENDING

  @Property({ type: "decimal", precision: 10, scale: 2 })
  weight_kg!: number

  @Property({ nullable: true })
  dimensions?: { l: number; w: number; h: number }

  @Property({ nullable: true })
  provider_shipment_id?: string

  @Property({ nullable: true })
  pickup_scheduled_at?: Date

  @Property({ nullable: true })
  picked_up_at?: Date

  @Property({ nullable: true })
  delivered_at?: Date

  @Property({ nullable: true })
  label_url?: string

  @Property({ nullable: true })
  manifest_url?: string

  @OneToMany(() => TrackingEvent, (event) => event.shipment, { cascade: [Cascade.ALL] })
  tracking_events = new Collection<TrackingEvent>(this)
}

@Entity({ tableName: "tracking_event" })
export class TrackingEvent extends MedusaModel {
  @ManyToOne(() => Shipment, { onDelete: "CASCADE" })
  shipment!: Shipment

  @Property()
  status!: string

  @Property({ nullable: true })
  description?: string

  @Property({ nullable: true })
  location?: string

  @Property()
  event_time!: Date

  @Property({ nullable: true })
  provider_event_code?: string
}
