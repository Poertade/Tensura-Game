# Blocos de efeito (proposta para o JSON Schema)

Princípio: skill, magia ou arte = lista de **blocos** + custo + tags. O código só implementa os blocos; os números ficam nos dados. Todo bloco tem `type` e `tags` opcionais; `target` em {self, target, area, projectile_hit, summon}.

## Blocos mínimos
| type | Parâmetros | Cobre |
|---|---|---|
| damage | amount, damage_type (physical, magic, fire, corrosion, slash, dark, ...), scaling (weapon_mult, stat), penetration | Fire Lance, Aura Slash, Predation |
| heal | amount, percent_max, resource (hp/mp/ap), cost_per_point | Healing, Chef, Self Regeneration |
| buff / debuff | stat, amount (add/mult), duration, stackable | Strength, Dragon Skin, Sage |
| status | status_id, level, duration, tick_amount, tick_interval | Poison, Corrosion |
| cleanse | status_ids/all, cost_per_level | Isolation, Chef |
| projectile | speed, damage_block, on_hit (blocks), pierce, lifetime, charge_levels | Fire Lance, Fire Bolt, Magic Bullet, Aura Slash |
| area | shape (sphere/box/cone), radius, tick_interval, effects (blocks), knockback | Fire Ball, Hellfire, Earthshatter Kick, Flame Breath |
| summon | entity_id, count, upkeep (resource/s), max_active, dismiss | Summon Elemental, Greater Elemental |
| shield | hp, area, duration, blocks (projectiles/entities), cooldown | Aura Shield |
| armor | armor_value, tier, exclusive_with | Dragon Skin, Body Armor |
| resource_convert | from, to, percent, interval | Battlewill |
| sense | range, detect (hostile, heat...), alert | Danger Sense |
| steal_skill | chance, categories, on (hit/kill), cooldown | Predator, Analysis |
| storage | slots, stack_size | Stomach |
| learn_bonus | extra_points | Sage, Great Sage |
| passive_trigger | trigger (tick, on_hit, on_kill), blocks | passivas |

## Wrapper do ability
`id, category, tags, cost {resource: mp|ap|ep|hp, amount, per: use|second|tick}, cast_time, cooldown, toggle, mastery {points_learn, points_master, upgrades: [{replace/override of blocks}]}, requirements {skills, race, spirit, ep}, blocks[]`. Mastery e evolução = sobrescrita de parâmetros (ex.: `evolves_to`).

## Perguntas
Divinas: bloco `faith_scaling` (poder = fé)? Ver Q15 em `tasks/questions.md`.
