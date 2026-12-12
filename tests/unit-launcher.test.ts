/**
 * Runs lua/launchers/unit-launcher-t3.lua from the bundle against mock unit
 * defs and checks that a shot's price follows the pool's average metal cost.
 */

import { describe, expect, test } from 'bun:test';

import { LuaFactory } from 'wasmoon';

import { getBundle } from './utils/bundle';

const LAUNCHER = 'lua/launchers/unit-launcher-t3.lua';

interface Launcher {
    weapondefs: {
        arm_botrail: {
            metalpershot: number;
            customparams: { spawns_name: string };
        };
    };
}

// Shallow stand-in for BAR's table.merge: enough for one level of weapondefs.
const MOCK_DEFS = `
function table.merge(target, data)
    local new = {}
    for k, v in pairs(target) do new[k] = v end
    for k, v in pairs(data) do
        if type(v) == 'table' and type(new[k]) == 'table' then
            new[k] = table.merge(new[k], v)
        else
            new[k] = v
        end
    end
    return new
end
UnitDefs = {
    armbotrail = { weapondefs = { arm_botrail = { customparams = {} } } },
    armt3aide = { buildoptions = {} },
    armbanth = { metalcost = 10000 },
    corjugg = { metalcost = 20000 },
    corkorg = { metalcost = 30000 },
}
`;

const bundle = getBundle();
const source = bundle?.files.find((file) => file.path === LAUNCHER)?.data;
if (!source) {
    throw new Error(`${LAUNCHER} should be in the bundle. Run bun run sync.`);
}

async function run(): Promise<Record<string, Launcher | undefined>> {
    const lua = await new LuaFactory().createEngine();
    try {
        return (await lua.doString(
            `${MOCK_DEFS}\n${source}\nreturn UnitDefs`
        )) as Record<string, Launcher | undefined>;
    } finally {
        lua.global.close();
    }
}

describe('T3 unit launcher', () => {
    test('prices a shot from the average metal of the units that exist', async () => {
        const weapon = (await run()).armbotrail_t3?.weapondefs.arm_botrail;

        // legeheatraymech is missing from the mock, so it leaves the pool
        expect(weapon?.customparams.spawns_name).toBe(
            'armbanth corjugg corkorg'
        );
        expect(weapon?.metalpershot).toBe(20000 * 1.2);
    });
});
