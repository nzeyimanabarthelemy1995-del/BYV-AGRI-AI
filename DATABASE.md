# BYV AGRI AI — DATABASE

All entities are Base44 entities (document store). Every record has built-in: `id`, `created_date`, `updated_date`, `created_by_id`.

## Entities

### Organization
`name*`, `country`, `currency` (default USD), `description`

### Farm
`name*`, `organization_id`, `owner_name`, `country`, `region`, `location`, `gps_lat`, `gps_lng`, `size`, `land_unit` (acres|hectares|sqm), `farm_type` (crop|livestock|mixed|poultry|dairy|aquaculture)

### Field
`farm_id*`, `name*`, `size`, `unit`, `current_crop`, `growth_stage`, `irrigation_status`, `disease_risk`, `soil_type`, `notes`

### Crop
`farm_id*`, `field_id`, `crop_name*`, `variety`, `planting_date`, `expected_harvest`, `area`, `area_unit`, `growth_stage`, `expected_yield`, `actual_yield`, `irrigation_schedule`, `status` (active|harvested|cancelled)

### Livestock
`farm_id*`, `animal_id`, `species*` (cattle|goats|sheep|pigs|poultry|rabbits|fish|other), `breed`, `sex`, `birth_date`, `weight`, `weight_unit`, `count`, `health_status`, `vaccination_due`, `production_stage`, `location`, `notes`

### Task
`farm_id*`, `title*`, `description`, `assigned_to`, `field_id`, `animal_group`, `due_date`, `priority` (low|medium|high|critical), `status` (pending|assigned|in_progress|completed|verified|cancelled)

## Row-Level Security
Every entity: read/update/delete = owner (`created_by_id == user.id`) OR admin role. create = owner only.

## Planned Entities (future phases)
HealthRecord, Feed, FeedInventory, InventoryItem, FinanceTransaction, Course, Lesson, Enrollment, Certificate, KnowledgeArticle, Product, Listing, Order, Expert, ProcessingBatch, Notification, AuditLog.