# BYV AGRI AI — DATABASE

All Base44 entities (document store). Built-ins on every record: `id`, `created_date`, `updated_date`, `created_by_id`. Operational entities carry `organization_id` and are org-scoped via RLS.

## Entities

### Organization (tenant root)
`name*`, `country`, `currency` (USD), `description` — RLS: owner + platform admin.

### OrganizationMember
`organization_id*`, `organization_name`, `user_id*`, `user_email`, `user_name`, `role*` (13-value enum), `status` (active/invited/suspended). RLS: read = org members; manage = org_admin/platform admin within org.

### Farm
`name*`, `organization_id*`, `owner_name`, `country`, `region`, `location`, `gps_lat`, `gps_lng`, `size`, `land_unit`, `farm_type`.

### Field
`organization_id*`, `farm_id*`, `name*`, `size`, `unit`, `current_crop`, `growth_stage`, `irrigation_status`, `disease_risk`, `soil_type`, `notes`.

### Crop
`organization_id*`, `farm_id*`, `field_id`, `crop_name*`, `variety`, `planting_date`, `expected_harvest`, `harvest_date`, `area`, `area_unit`, `seed_quantity`, `seed_unit`, `growth_stage` (incl. planning), `expected_yield`, `actual_yield`, `yield_unit`, `irrigation_method`, `fertilizer`, `pest_management`, `disease_observations`, `status`, `notes`.

### Livestock
`organization_id*`, `farm_id*`, `animal_id`, `is_group`, `group_name`, `species*` (free string), `species_label`, `breed`, `sex`, `birth_date`, `weight`, `weight_unit`, `count`, `health_status`, `vaccination_due`, `production_type`, `production_stage`, `location`, `status` (active/archived/sold/deceased), `notes`.

### Task
`organization_id*`, `farm_id*`, `title*`, `description`, `assigned_to`, `field_id`, `module` (general/crops/livestock/health/feed/inventory), `related_crop_id`, `related_livestock_id`, `related_health_id`, `related_feed_id`, `related_inventory_id`, `due_date`, `priority`, `status`.

### HealthRecord
`organization_id*`, `farm_id*`, `livestock_id`, `animal_group`, `observation_date*`, `symptoms`, `observations`, `weight`, `temperature`, `appetite`, `behavior`, `health_status`, `treatment_notes`, `vaccination`, `vaccination_name`, `deworming`, `follow_up_date`, `professional_review`, `professional_notes`, `attachment_uri`, `created_by_name`.

### FeedType
`organization_id*`, `name*`, `category`, `unit`, `cost`, `supplier`, `protein_percentage`, `notes`.

### FeedRecord
`organization_id*`, `farm_id*`, `livestock_id`, `animal_group`, `feed_type_id`, `feed_name`, `quantity`, `unit`, `feeding_date*`, `notes`.

### InventoryItem
`organization_id*`, `farm_id`, `name*`, `category*`, `quantity`, `unit`, `location`, `supplier`, `cost`, `reorder_level`, `status` (in_stock/low_stock/out_of_stock), `notes`.

### InventoryTransaction (append-only audit trail)
`organization_id*`, `inventory_item_id*`, `item_name`, `type*` (stock_in/stock_out/adjustment/transfer), `quantity`, `unit`, `reason`, `from_location`, `to_location`, `related_farm_id`, `notes`.

## Row-Level Security
Org-scoped on every operational entity: `read/create/update/delete: data.organization_id == user.data.organization_id OR platform admin`. OrganizationMember management additionally requires `org_role == org_admin`.

## Data Relationships
Organization → Members; Organization → Farms → Fields → Crops; Farm → Livestock (individual|group) → HealthRecords + FeedRecords; Organization → InventoryItems → InventoryTransactions; Tasks link to any operational record via `module` + `related_*_id`.