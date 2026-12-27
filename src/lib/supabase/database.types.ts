
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "appointments": {
                  Row: {
                    "booked_online_as": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"ends_at": string,"id": string,"organization_id": string,"price": number | null,"service_id": string,"service_name": string,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "booked_online_as"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"ends_at": string,"id"?: string,"organization_id": string,"price"?: number | null,"service_id": string,"service_name": string,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"]
                  }
                  Update: {
                    "booked_online_as"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"ends_at"?: string,"id"?: string,"organization_id"?: string,"price"?: number | null,"service_id"?: string,"service_name"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_settings": {
                  Row: {
                    "capacity": number,"online_enabled": boolean,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number,"online_enabled"?: boolean,"organization_id": string
                  }
                  Update: {
                    "capacity"?: number,"online_enabled"?: boolean,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_settings_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"cash_sessions": {
                  Row: {
                    "closed_at": string | null,"closed_by": string | null,"counted_amount": number | null,"difference": number | null,"expected_amount": number | null,"id": string,"opened_at": string,"opened_by": string | null,"opening_amount": number,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"closed_by"?: string | null,"counted_amount"?: number | null,"difference"?: never,"expected_amount"?: number | null,"id"?: string,"opened_at"?: string,"opened_by"?: string | null,"opening_amount": number,"organization_id": string
                  }
                  Update: {
                    "closed_at"?: string | null,"closed_by"?: string | null,"counted_amount"?: number | null,"difference"?: never,"expected_amount"?: number | null,"id"?: string,"opened_at"?: string,"opened_by"?: string | null,"opening_amount"?: number,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cash_sessions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"cash_withdrawals": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"description": string,"id": string,"organization_id": string,"session_id": string,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"description": string,"id"?: string,"organization_id": string,"session_id": string,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"description"?: string,"id"?: string,"organization_id"?: string,"session_id"?: string,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cash_withdrawals_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cash_withdrawals_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "cash_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"closed_days": {
                  Row: {
                    "day": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"organization_id": string
                  }
                  Update: {
                    "day"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "closed_days_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"credit_movements": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"customer_id": string,"description": string | null,"id": string,"method": Database["public"]['Enums']["payment_method"] | null,"organization_id": string,"reason": Database["public"]['Enums']["credit_reason"],"sale_id": string | null,"session_id": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"description"?: string | null,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"] | null,"organization_id": string,"reason": Database["public"]['Enums']["credit_reason"],"sale_id"?: string | null,"session_id"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"description"?: string | null,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"] | null,"organization_id"?: string,"reason"?: Database["public"]['Enums']["credit_reason"],"sale_id"?: string | null,"session_id"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "credit_movements_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "credit_movements_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "credit_movements_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: true
      referencedRelation: "sales"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "credit_movements_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "cash_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"id": string,"name": string,"notes": string | null,"organization_id": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"organization_id": string,"phone"?: string | null
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"organization_id"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "active": boolean,"created_at": string,"organization_id": string,"role": Database["public"]['Enums']["membership_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"organization_id": string,"role": Database["public"]['Enums']["membership_role"],"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"organization_id"?: string,"role"?: Database["public"]['Enums']["membership_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"modules": {
                  Row: {
                    "depends_on": (string)[],"key": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "depends_on"?: (string)[],"key": string,"name": string
                  }
                  Update: {
                    "depends_on"?: (string)[],"key"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"opening_hours": {
                  Row: {
                    "closes_at": string,"opens_at": string,"organization_id": string,"recloses_at": string | null,"reopens_at": string | null,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closes_at": string,"opens_at": string,"organization_id": string,"recloses_at"?: string | null,"reopens_at"?: string | null,"weekday": number
                  }
                  Update: {
                    "closes_at"?: string,"opens_at"?: string,"organization_id"?: string,"recloses_at"?: string | null,"reopens_at"?: string | null,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "opening_hours_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_modules": {
                  Row: {
                    "enabled": boolean,"module_key": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"module_key": string,"organization_id": string
                  }
                  Update: {
                    "enabled"?: boolean,"module_key"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_modules_module_key_fkey"
      columns: ["module_key"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "organization_modules_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "business_type": Database["public"]['Enums']["business_type"],"created_at": string,"id": string,"logo_url": string | null,"name": string,"primary_color": string | null,"slug": string,"status": Database["public"]['Enums']["organization_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "business_type": Database["public"]['Enums']["business_type"],"created_at"?: string,"id"?: string,"logo_url"?: string | null,"name": string,"primary_color"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["organization_status"]
                  }
                  Update: {
                    "business_type"?: Database["public"]['Enums']["business_type"],"created_at"?: string,"id"?: string,"logo_url"?: string | null,"name"?: string,"primary_color"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["organization_status"]
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"method": Database["public"]['Enums']["payment_method"],"organization_id": string,"sale_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"method": Database["public"]['Enums']["payment_method"],"organization_id": string,"sale_id": string
                  }
                  Update: {
                    "amount"?: number,"method"?: Database["public"]['Enums']["payment_method"],"organization_id"?: string,"sale_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"id": string,"name": string,"organization_id": string,"price": number,"unit": Database["public"]['Enums']["product_unit"]
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"name": string,"organization_id": string,"price": number,"unit"?: Database["public"]['Enums']["product_unit"]
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"organization_id"?: string,"price"?: number,"unit"?: Database["public"]['Enums']["product_unit"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"sale_items": {
                  Row: {
                    "name": string,"organization_id": string,"product_id": string,"quantity": number,"sale_id": string,"unit": Database["public"]['Enums']["product_unit"],"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "name": string,"organization_id": string,"product_id": string,"quantity": number,"sale_id": string,"unit": Database["public"]['Enums']["product_unit"],"unit_price": number
                  }
                  Update: {
                    "name"?: string,"organization_id"?: string,"product_id"?: string,"quantity"?: number,"sale_id"?: string,"unit"?: Database["public"]['Enums']["product_unit"],"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "sale_items_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sale_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sale_items_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["id"]
    }
                  ]
                },"sales": {
                  Row: {
                    "created_at": string,"created_by": string | null,"customer_id": string | null,"description": string | null,"id": string,"organization_id": string,"session_id": string,"total": number,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description"?: string | null,"id"?: string,"organization_id": string,"session_id": string,"total": number,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description"?: string | null,"id"?: string,"organization_id"?: string,"session_id"?: string,"total"?: number,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sales_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "cash_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"services": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"duration_minutes": number,"id": string,"name": string,"organization_id": string,"price": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"duration_minutes": number,"id"?: string,"name": string,"organization_id": string,"price"?: number | null
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"duration_minutes"?: number,"id"?: string,"name"?: string,"organization_id"?: string,"price"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_levels": {
                  Row: {
                    "min_quantity": number | null,"organization_id": string,"product_id": string,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "min_quantity"?: number | null,"organization_id": string,"product_id": string,"quantity"?: number
                  }
                  Update: {
                    "min_quantity"?: number | null,"organization_id"?: string,"product_id"?: string,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_levels_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_levels_product_id_fkey"
      columns: ["product_id"]
isOneToOne: true
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_movements": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"organization_id": string,"product_id": string,"quantity": number,"reason": Database["public"]['Enums']["stock_reason"],"sale_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"organization_id": string,"product_id": string,"quantity": number,"reason": Database["public"]['Enums']["stock_reason"],"sale_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"organization_id"?: string,"product_id"?: string,"quantity"?: number,"reason"?: Database["public"]['Enums']["stock_reason"],"sale_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_credit":
{ Args: { "p_amount": number,"p_customer_id": string,"p_description"?: string }; Returns: undefined
                           },
"add_employee":
{ Args: { "p_organization_id": string,"p_user_id": string }; Returns: undefined
                           },
"add_stock":
{ Args: { "p_product_id": string,"p_quantity": number }; Returns: undefined
                           },
"book_appointment":
{ Args: { "p_customer_id"?: string,"p_customer_name"?: string,"p_customer_phone"?: string,"p_organization_id": string,"p_service_id": string,"p_starts_at": string }; Returns: string
                           },
"booking_page":
{ Args: { "p_slug": string }; Returns: {
              "is_open": boolean,"name": string
            }[]
                           },
"booking_services":
{ Args: { "p_slug": string }; Returns: {
              "duration_minutes": number,"id": string,"name": string,"price": number
            }[]
                           },
"booking_slots":
{ Args: { "p_service_id": string,"p_slug": string }; Returns: {
              "starts_at": string
            }[]
                           },
"can_reset_employee_password":
{ Args: { "p_organization_id": string,"p_user_id": string }; Returns: boolean
                           },
"cash_session_credit_payments":
{ Args: { "p_session_id": string }; Returns: {
              "amount": number,"method": Database["public"]['Enums']["payment_method"]
            }[]
                           },
"cash_session_payments":
{ Args: { "p_session_id": string }; Returns: {
              "amount": number,"method": Database["public"]['Enums']["payment_method"]
            }[]
                           },
"cash_session_totals":
{ Args: { "p_session_id": string }; Returns: {
              "expected_amount": number,"sales_count": number,"sales_total": number
            }[]
                           },
"cash_session_withdrawn":
{ Args: { "p_session_id": string }; Returns: number
                           },
"change_appointment_status":
{ Args: { "p_appointment_id": string,"p_status": Database["public"]['Enums']["appointment_status"] }; Returns: undefined
                           },
"close_cash_session":
{ Args: { "p_counted_amount": number,"p_session_id": string }; Returns: undefined
                           },
"count_stock":
{ Args: { "p_product_id": string,"p_quantity": number }; Returns: undefined
                           },
"create_organization":
{ Args: { "p_business_type": Database["public"]['Enums']["business_type"],"p_module_keys": (string)[],"p_name": string,"p_owner_id": string,"p_slug": string }; Returns: string
                           },
"credit_total":
{ Args: { "p_organization_id": string }; Returns: number
                           },
"customer_balance":
{ Args: { "p_customer_id": string }; Returns: number
                           },
"customer_balances":
{ Args: { "p_organization_id": string }; Returns: {
              "balance": number,"customer_id": string,"name": string
            }[]
                           },
"register_credit_payment":
{ Args: { "p_amount": number,"p_customer_id": string,"p_method": Database["public"]['Enums']["payment_method"] }; Returns: undefined
                           },
"register_sale":
{ Args: { "p_customer_id"?: string,"p_description"?: string,"p_items"?: Json,"p_organization_id": string,"p_payments": Json }; Returns: string
                           },
"register_withdrawal":
{ Args: { "p_amount": number,"p_description": string,"p_organization_id": string }; Returns: undefined
                           },
"report_appointments":
{ Args: { "p_from": string,"p_organization_id": string,"p_to": string }; Returns: {
              "booked_count": number,"cancelled_count": number
            }[]
                           },
"report_payments":
{ Args: { "p_from": string,"p_organization_id": string,"p_to": string }; Returns: {
              "amount": number,"method": Database["public"]['Enums']["payment_method"]
            }[]
                           },
"report_sales_by_day":
{ Args: { "p_from": string,"p_organization_id": string,"p_to": string }; Returns: {
              "day": string,"sales_count": number,"sales_total": number
            }[]
                           },
"report_sales_summary":
{ Args: { "p_from": string,"p_organization_id": string,"p_to": string }; Returns: {
              "sales_average": number,"sales_count": number,"sales_total": number
            }[]
                           },
"report_top_products":
{ Args: { "p_from": string,"p_limit": number,"p_organization_id": string,"p_to": string }; Returns: {
              "amount": number,"name": string,"product_id": string,"quantity": number,"unit": Database["public"]['Enums']["product_unit"]
            }[]
                           },
"report_top_services":
{ Args: { "p_from": string,"p_limit": number,"p_organization_id": string,"p_to": string }; Returns: {
              "booked_count": number,"name": string,"service_id": string
            }[]
                           },
"request_appointment":
{ Args: { "p_name": string,"p_phone": string,"p_service_id": string,"p_slug": string,"p_starts_at": string }; Returns: undefined
                           },
"save_booking_settings":
{ Args: { "p_capacity": number,"p_hours": Json,"p_online_enabled": boolean,"p_organization_id": string }; Returns: undefined
                           },
"set_employee_access":
{ Args: { "p_active": boolean,"p_organization_id": string,"p_user_id": string }; Returns: undefined
                           },
"set_organization_modules":
{ Args: { "p_module_keys": (string)[],"p_organization_id": string }; Returns: undefined
                           },
"void_credit_movement":
{ Args: { "p_movement_id": string }; Returns: undefined
                           },
"void_sale":
{ Args: { "p_sale_id": string }; Returns: undefined
                           },
"void_withdrawal":
{ Args: { "p_withdrawal_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "appointment_status": "pendiente"|"confirmado"|"cancelado"|"cumplido","business_type": "mercado"|"almacen"|"kiosco"|"peluqueria"|"barberia"|"otro","credit_reason": "venta"|"anotado"|"pago","membership_role": "admin"|"empleado","organization_status": "activo"|"suspendido","payment_method": "efectivo"|"transferencia"|"qr"|"debito"|"credito"|"fiado","product_unit": "unidad"|"kilo","stock_reason": "venta"|"anulacion"|"ingreso"|"conteo"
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
  "public": {
          Enums: {
            "appointment_status": ["pendiente", "confirmado", "cancelado", "cumplido"],"business_type": ["mercado", "almacen", "kiosco", "peluqueria", "barberia", "otro"],"credit_reason": ["venta", "anotado", "pago"],"membership_role": ["admin", "empleado"],"organization_status": ["activo", "suspendido"],"payment_method": ["efectivo", "transferencia", "qr", "debito", "credito", "fiado"],"product_unit": ["unidad", "kilo"],"stock_reason": ["venta", "anulacion", "ingreso", "conteo"]
          }
        }
} as const
