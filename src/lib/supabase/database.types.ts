
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "categories": {
                  Row: {
                    "created_at": string,"default_storage": Database["public"]['Enums']["storage_type"],"icon": string,"id": number,"image_url": string | null,"is_active": boolean,"is_perishable": boolean,"name_ru": string,"name_uz": string,"requires_review": boolean,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_storage"?: Database["public"]['Enums']["storage_type"],"icon"?: string,"id"?: never,"image_url"?: string | null,"is_active"?: boolean,"is_perishable"?: boolean,"name_ru": string,"name_uz": string,"requires_review"?: boolean,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"default_storage"?: Database["public"]['Enums']["storage_type"],"icon"?: string,"id"?: never,"image_url"?: string | null,"is_active"?: boolean,"is_perishable"?: boolean,"name_ru"?: string,"name_uz"?: string,"requires_review"?: boolean,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"complaints": {
                  Row: {
                    "created_at": string,"details": string,"handled_by": string | null,"id": string,"organization_id": string | null,"product_id": string | null,"reason": Database["public"]['Enums']["complaint_reason"],"reporter_id": string,"resolution": string | null,"resolved_at": string | null,"status": Database["public"]['Enums']["complaint_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details": string,"handled_by"?: string | null,"id"?: string,"organization_id"?: string | null,"product_id"?: string | null,"reason": Database["public"]['Enums']["complaint_reason"],"reporter_id": string,"resolution"?: string | null,"resolved_at"?: string | null,"status"?: Database["public"]['Enums']["complaint_status"]
                  }
                  Update: {
                    "created_at"?: string,"details"?: string,"handled_by"?: string | null,"id"?: string,"organization_id"?: string | null,"product_id"?: string | null,"reason"?: Database["public"]['Enums']["complaint_reason"],"reporter_id"?: string,"resolution"?: string | null,"resolved_at"?: string | null,"status"?: Database["public"]['Enums']["complaint_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "complaints_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "complaints_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "complaints_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "complaints_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_requests": {
                  Row: {
                    "city": string | null,"created_at": string,"email": string | null,"id": string,"kind": string,"message": string | null,"name": string,"organization": string | null,"phone": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"kind"?: string,"message"?: string | null,"name": string,"organization"?: string | null,"phone": string,"status"?: string
                  }
                  Update: {
                    "city"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"kind"?: string,"message"?: string | null,"name"?: string,"organization"?: string | null,"phone"?: string,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"deliveries": {
                  Row: {
                    "assigned_at": string | null,"boxes_count": number,"city": string,"created_at": string,"delivered_at": string | null,"donor_name": string,"donor_org_id": string,"dropoff_address": string,"dropoff_lat": number | null,"dropoff_lng": number | null,"id": string,"is_demo": boolean,"notes": string | null,"picked_up_at": string | null,"pickup_address": string,"pickup_lat": number | null,"pickup_lng": number | null,"product_title": string,"recipient_name": string,"recipient_org_id": string,"requires_cold_chain": boolean,"reservation_id": string,"status": Database["public"]['Enums']["delivery_status"],"updated_at": string,"volunteer_id": string | null,"volunteer_note": string | null,"window_end": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_at"?: string | null,"boxes_count"?: number,"city": string,"created_at"?: string,"delivered_at"?: string | null,"donor_name": string,"donor_org_id": string,"dropoff_address": string,"dropoff_lat"?: number | null,"dropoff_lng"?: number | null,"id"?: string,"is_demo"?: boolean,"notes"?: string | null,"picked_up_at"?: string | null,"pickup_address": string,"pickup_lat"?: number | null,"pickup_lng"?: number | null,"product_title": string,"recipient_name": string,"recipient_org_id": string,"requires_cold_chain"?: boolean,"reservation_id": string,"status"?: Database["public"]['Enums']["delivery_status"],"updated_at"?: string,"volunteer_id"?: string | null,"volunteer_note"?: string | null,"window_end": string,"window_start": string
                  }
                  Update: {
                    "assigned_at"?: string | null,"boxes_count"?: number,"city"?: string,"created_at"?: string,"delivered_at"?: string | null,"donor_name"?: string,"donor_org_id"?: string,"dropoff_address"?: string,"dropoff_lat"?: number | null,"dropoff_lng"?: number | null,"id"?: string,"is_demo"?: boolean,"notes"?: string | null,"picked_up_at"?: string | null,"pickup_address"?: string,"pickup_lat"?: number | null,"pickup_lng"?: number | null,"product_title"?: string,"recipient_name"?: string,"recipient_org_id"?: string,"requires_cold_chain"?: boolean,"reservation_id"?: string,"status"?: Database["public"]['Enums']["delivery_status"],"updated_at"?: string,"volunteer_id"?: string | null,"volunteer_note"?: string | null,"window_end"?: string,"window_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "deliveries_donor_org_id_fkey"
      columns: ["donor_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deliveries_recipient_org_id_fkey"
      columns: ["recipient_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deliveries_reservation_id_fkey"
      columns: ["reservation_id"]
isOneToOne: true
      referencedRelation: "reservations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deliveries_volunteer_id_fkey"
      columns: ["volunteer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": number,"reason": string | null,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"reason"?: string | null,"target_id": string,"target_type": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"reason"?: string | null,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"id": string,"link": string | null,"payload": NonNullable<Json>,"read_at": string | null,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"link"?: string | null,"payload"?: NonNullable<Json>,"read_at"?: string | null,"type": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"link"?: string | null,"payload"?: NonNullable<Json>,"read_at"?: string | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_private": {
                  Row: {
                    "contact_email": string | null,"contact_name": string,"contact_phone": string,"legal_name": string,"organization_id": string,"sanitary_info": string | null,"tax_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email"?: string | null,"contact_name": string,"contact_phone": string,"legal_name": string,"organization_id": string,"sanitary_info"?: string | null,"tax_id": string,"updated_at"?: string
                  }
                  Update: {
                    "contact_email"?: string | null,"contact_name"?: string,"contact_phone"?: string,"legal_name"?: string,"organization_id"?: string,"sanitary_info"?: string | null,"tax_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_private_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "address": string,"city": string,"created_at": string,"description": string | null,"id": string,"is_demo": boolean,"kind": Database["public"]['Enums']["org_kind"],"lat": number | null,"lng": number | null,"name": string,"org_type": Database["public"]['Enums']["org_type"],"owner_id": string,"reservation_limit": number,"status": Database["public"]['Enums']["org_status"],"status_reason": string | null,"updated_at": string,"verified_at": string | null,"verified_by": string | null,"working_hours": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"city": string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_demo"?: boolean,"kind": Database["public"]['Enums']["org_kind"],"lat"?: number | null,"lng"?: number | null,"name": string,"org_type": Database["public"]['Enums']["org_type"],"owner_id": string,"reservation_limit"?: number,"status"?: Database["public"]['Enums']["org_status"],"status_reason"?: string | null,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null,"working_hours"?: string | null
                  }
                  Update: {
                    "address"?: string,"city"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_demo"?: boolean,"kind"?: Database["public"]['Enums']["org_kind"],"lat"?: number | null,"lng"?: number | null,"name"?: string,"org_type"?: Database["public"]['Enums']["org_type"],"owner_id"?: string,"reservation_limit"?: number,"status"?: Database["public"]['Enums']["org_status"],"status_reason"?: string | null,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null,"working_hours"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "organizations_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organizations_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "allergens": string | null,"boxes_count": number | null,"category_id": number,"city": string,"created_at": string,"created_by": string | null,"description": string | null,"expiry_date": string,"expiry_kind": Database["public"]['Enums']["expiry_kind"],"id": string,"is_demo": boolean,"labeling_present": boolean,"lat": number | null,"lng": number | null,"moderation_note": string | null,"organization_id": string,"packaging_intact": boolean,"photos": (string)[],"pickup_address": string,"pickup_from": string,"pickup_notes": string | null,"pickup_until": string,"production_date": string | null,"published_at": string | null,"quantity": number,"quantity_available": number,"review_flags": (string)[],"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["product_status"],"storage": Database["public"]['Enums']["storage_type"],"storage_confirmed": boolean,"temp_max": number | null,"temp_min": number | null,"title": string,"unit": Database["public"]['Enums']["product_unit"],"updated_at": string,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "allergens"?: string | null,"boxes_count"?: number | null,"category_id": number,"city": string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"expiry_date": string,"expiry_kind"?: Database["public"]['Enums']["expiry_kind"],"id"?: string,"is_demo"?: boolean,"labeling_present"?: boolean,"lat"?: number | null,"lng"?: number | null,"moderation_note"?: string | null,"organization_id": string,"packaging_intact"?: boolean,"photos"?: (string)[],"pickup_address": string,"pickup_from": string,"pickup_notes"?: string | null,"pickup_until": string,"production_date"?: string | null,"published_at"?: string | null,"quantity": number,"quantity_available": number,"review_flags"?: (string)[],"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["product_status"],"storage"?: Database["public"]['Enums']["storage_type"],"storage_confirmed"?: boolean,"temp_max"?: number | null,"temp_min"?: number | null,"title": string,"unit": Database["public"]['Enums']["product_unit"],"updated_at"?: string,"weight_kg"?: number | null
                  }
                  Update: {
                    "allergens"?: string | null,"boxes_count"?: number | null,"category_id"?: number,"city"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"expiry_date"?: string,"expiry_kind"?: Database["public"]['Enums']["expiry_kind"],"id"?: string,"is_demo"?: boolean,"labeling_present"?: boolean,"lat"?: number | null,"lng"?: number | null,"moderation_note"?: string | null,"organization_id"?: string,"packaging_intact"?: boolean,"photos"?: (string)[],"pickup_address"?: string,"pickup_from"?: string,"pickup_notes"?: string | null,"pickup_until"?: string,"production_date"?: string | null,"published_at"?: string | null,"quantity"?: number,"quantity_available"?: number,"review_flags"?: (string)[],"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["product_status"],"storage"?: Database["public"]['Enums']["storage_type"],"storage_confirmed"?: boolean,"temp_max"?: number | null,"temp_min"?: number | null,"title"?: string,"unit"?: Database["public"]['Enums']["product_unit"],"updated_at"?: string,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "city": string | null,"created_at": string,"email": string | null,"full_name": string,"id": string,"is_blocked": boolean,"is_demo": boolean,"is_verified": boolean,"locale": string,"phone": string | null,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id": string,"is_blocked"?: boolean,"is_demo"?: boolean,"is_verified"?: boolean,"locale"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "city"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"is_blocked"?: boolean,"is_demo"?: boolean,"is_verified"?: boolean,"locale"?: string,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reservations": {
                  Row: {
                    "boxes_count": number | null,"cancelled_at": string | null,"cold_chain_confirmed": boolean,"comment": string | null,"completed_at": string | null,"confirmed_at": string | null,"created_at": string,"created_by": string | null,"donor_note": string | null,"donor_org_id": string,"handed_over_at": string | null,"id": string,"is_demo": boolean,"needs_delivery": boolean,"pickup_at": string,"product_id": string,"quantity": number,"receipt_note": string | null,"recipient_org_id": string,"share_story": boolean,"status": Database["public"]['Enums']["reservation_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "boxes_count"?: number | null,"cancelled_at"?: string | null,"cold_chain_confirmed"?: boolean,"comment"?: string | null,"completed_at"?: string | null,"confirmed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"donor_note"?: string | null,"donor_org_id": string,"handed_over_at"?: string | null,"id"?: string,"is_demo"?: boolean,"needs_delivery"?: boolean,"pickup_at": string,"product_id": string,"quantity": number,"receipt_note"?: string | null,"recipient_org_id": string,"share_story"?: boolean,"status"?: Database["public"]['Enums']["reservation_status"],"updated_at"?: string
                  }
                  Update: {
                    "boxes_count"?: number | null,"cancelled_at"?: string | null,"cold_chain_confirmed"?: boolean,"comment"?: string | null,"completed_at"?: string | null,"confirmed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"donor_note"?: string | null,"donor_org_id"?: string,"handed_over_at"?: string | null,"id"?: string,"is_demo"?: boolean,"needs_delivery"?: boolean,"pickup_at"?: string,"product_id"?: string,"quantity"?: number,"receipt_note"?: string | null,"recipient_org_id"?: string,"share_story"?: boolean,"status"?: Database["public"]['Enums']["reservation_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reservations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reservations_donor_org_id_fkey"
      columns: ["donor_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reservations_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reservations_recipient_org_id_fkey"
      columns: ["recipient_org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_active_reservation_count":
{ Args: { "p_product_id": string }; Returns: number
                           },
"_cancel_delivery":
{ Args: { "p_reason"?: string,"p_reservation_id": string }; Returns: undefined
                           },
"_completed_quantity":
{ Args: { "p_product_id": string }; Returns: number
                           },
"_is_client_op":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"_org_state":
{ Args: { "p_org_id": string }; Returns: Record<string, unknown>
                           },
"_return_quantity":
{ Args: { "p_product_id": string,"p_qty": number }; Returns: undefined
                           },
"_trusted":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"admin_create_product":
{ Args: { "p_allergens": string | null,"p_boxes_count": number | null,"p_category_id": number,"p_city": string,"p_description": string | null,"p_expiry_date": string,"p_expiry_kind": string,"p_intent": string,"p_labeling_present": boolean,"p_lat": number | null,"p_lng": number | null,"p_org_id": string,"p_packaging_intact": boolean,"p_photos": string[],"p_pickup_address": string,"p_pickup_from": string,"p_pickup_notes": string | null,"p_pickup_until": string,"p_production_date": string | null,"p_quantity": number,"p_storage": string,"p_storage_confirmed": boolean,"p_temp_max": number | null,"p_temp_min": number | null,"p_title": string,"p_unit": string,"p_weight_kg": number | null }; Returns: string
                           },
"admin_handle_complaint":
{ Args: { "p_block_product"?: boolean,"p_complaint_id": string,"p_resolution"?: string,"p_status": Database["public"]['Enums']["complaint_status"] }; Returns: undefined
                           },
"admin_moderate_product":
{ Args: { "p_action": string,"p_product_id": string,"p_reason"?: string }; Returns: undefined
                           },
"admin_set_org_status":
{ Args: { "p_org_id": string,"p_reason"?: string,"p_reservation_limit"?: number,"p_status": Database["public"]['Enums']["org_status"] }; Returns: undefined
                           },
"admin_set_reservation_limit":
{ Args: { "p_limit": number,"p_org_id": string }; Returns: undefined
                           },
"admin_set_user":
{ Args: { "p_is_blocked"?: boolean,"p_is_verified"?: boolean,"p_reason"?: string,"p_user_id": string }; Returns: undefined
                           },
"can_see_product":
{ Args: { "p_product_id": string }; Returns: boolean
                           },
"can_see_reservation":
{ Args: { "p_reservation_id": string }; Returns: boolean
                           },
"category_offer_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "category_id": number,"offers": number
            }[]
                           },
"claim_delivery":
{ Args: { "p_delivery_id": string }; Returns: undefined
                           },
"current_app_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["user_role"]
                           },
"delivery_action":
{ Args: { "p_action": string,"p_delivery_id": string,"p_note"?: string }; Returns: undefined
                           },
"delivery_volunteer_contact":
{ Args: { "p_reservation_id": string }; Returns: {
              "full_name": string,"phone": string
            }[]
                           },
"donor_withdraw_product":
{ Args: { "p_product_id": string,"p_reason"?: string }; Returns: undefined
                           },
"expire_overdue":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"is_active_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_counterparty":
{ Args: { "p_org_id": string }; Returns: boolean
                           },
"is_verified_volunteer":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"log_action":
{ Args: { "p_action": string,"p_details"?: Json,"p_reason"?: string,"p_target_id": string,"p_target_type": string }; Returns: undefined
                           },
"mark_notifications_read":
{ Args: { "p_id"?: string }; Returns: undefined
                           },
"my_org_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"notify":
{ Args: { "p_link"?: string,"p_payload"?: Json,"p_type": string,"p_user": string }; Returns: undefined
                           },
"notify_admins":
{ Args: { "p_link"?: string,"p_payload"?: Json,"p_type": string }; Returns: undefined
                           },
"notify_org":
{ Args: { "p_link"?: string,"p_org": string,"p_payload"?: Json,"p_type": string }; Returns: undefined
                           },
"public_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"reservation_action":
{ Args: { "p_action": string,"p_boxes"?: number,"p_note"?: string,"p_reservation_id": string,"p_share_story"?: boolean }; Returns: undefined
                           },
"reserve_product":
{ Args: { "p_cold_chain_confirmed"?: boolean,"p_comment"?: string,"p_needs_delivery"?: boolean,"p_pickup_at": string,"p_product_id": string,"p_quantity": number }; Returns: string
                           },
"success_stories":
{ Args: { "p_limit"?: number }; Returns: {
              "category_slug": string,"city": string,"completed_at": string,"donor_name": string,"donor_type": Database["public"]['Enums']["org_type"],"id": string,"is_demo": boolean,"note": string,"photo": string,"product_title": string,"quantity": number,"recipient_name": string,"unit": Database["public"]['Enums']["product_unit"]
            }[]
                           },
"today_uz":
{ Args: Record<PropertyKey, never>; Returns: string
                           }
          }
          Enums: {
            "complaint_reason": "expired"|"damaged_packaging"|"storage_violation"|"wrong_info"|"no_show"|"fraud"|"other","complaint_status": "open"|"in_review"|"resolved"|"dismissed","delivery_status": "open"|"assigned"|"picked_up"|"delivered"|"cancelled","expiry_kind": "use_by"|"best_before","org_kind": "donor"|"recipient","org_status": "pending"|"verified"|"rejected"|"suspended","org_type": "supermarket"|"grocery"|"cafe"|"restaurant"|"bakery"|"producer"|"other_donor"|"charity"|"food_bank"|"social_center"|"shelter"|"other_recipient","product_status": "draft"|"pending_review"|"published"|"reserved"|"completed"|"expired"|"removed"|"blocked","product_unit": "kg"|"pcs"|"l"|"box"|"pack","reservation_status": "pending"|"confirmed"|"rejected"|"cancelled"|"in_transit"|"delivered"|"completed"|"expired","storage_type": "ambient"|"chilled"|"frozen","user_role": "donor"|"recipient"|"volunteer"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "complaint_reason": ["expired", "damaged_packaging", "storage_violation", "wrong_info", "no_show", "fraud", "other"],"complaint_status": ["open", "in_review", "resolved", "dismissed"],"delivery_status": ["open", "assigned", "picked_up", "delivered", "cancelled"],"expiry_kind": ["use_by", "best_before"],"org_kind": ["donor", "recipient"],"org_status": ["pending", "verified", "rejected", "suspended"],"org_type": ["supermarket", "grocery", "cafe", "restaurant", "bakery", "producer", "other_donor", "charity", "food_bank", "social_center", "shelter", "other_recipient"],"product_status": ["draft", "pending_review", "published", "reserved", "completed", "expired", "removed", "blocked"],"product_unit": ["kg", "pcs", "l", "box", "pack"],"reservation_status": ["pending", "confirmed", "rejected", "cancelled", "in_transit", "delivered", "completed", "expired"],"storage_type": ["ambient", "chilled", "frozen"],"user_role": ["donor", "recipient", "volunteer", "admin"]
          }
        }
} as const
