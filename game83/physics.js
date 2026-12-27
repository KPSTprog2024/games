// Neon Lane — original stage geometry, crossing events and swept-circle test.
const SIZE = 1000;
const CENTER = {
    x: 500,
    y: 500
};
const BALL_RADIUS = 16;
const BALL_SPEED = 480;
const STORAGE_KEY = "game83.neon.run.v1";
const FIXED_STEP = 1 / 120;
const INITIAL_RUN = {
    stageIndex: 0,
    tries: 5,
    tryMode: "limited",
    soundEnabled: true,
    intersectionSound: "chip",
    results: [],
    totalActiveMs: 0
};
const add = (a, b)=>({
        x: a.x + b.x,
        y: a.y + b.y
    });
const sub = (a, b)=>({
        x: a.x - b.x,
        y: a.y - b.y
    });
const scale = (p, n)=>({
        x: p.x * n,
        y: p.y * n
    });
const length = (p)=>Math.hypot(p.x, p.y);
const laneLength = (lane)=>length(sub(lane.end, lane.start));
const clamp = (value, min, max)=>Math.min(max, Math.max(min, value));
const cross = (a, b)=>a.x * b.y - a.y * b.x;
function samePhysicalLine(a, b) {
    const direction = sub(a.end, a.start);
    const tolerance = 0.001 * laneLength(a) * laneLength(b);
    return Math.abs(cross(direction, sub(b.start, a.start))) <= tolerance && Math.abs(cross(direction, sub(b.end, a.start))) <= tolerance;
}
function assertUniquePhysicalLines(stage) {
    for(let first = 0; first < stage.lanes.length; first += 1){
        for(let second = first + 1; second < stage.lanes.length; second += 1){
            if (samePhysicalLine(stage.lanes[first], stage.lanes[second])) {
                throw new Error(`Stage ${stage.id}: lanes ${stage.lanes[first].id} and ${stage.lanes[second].id} share one physical line.`);
            }
        }
    }
    return stage;
}
function linePoint(lane, phase) {
    const len = laneLength(lane);
    const cycle = (phase % (len * 2) + len * 2) % (len * 2);
    const along = cycle <= len ? cycle : len * 2 - cycle;
    const direction = scale(sub(lane.end, lane.start), 1 / len);
    return add(lane.start, scale(direction, along));
}
function rayBoundary(shape, perimeter) {
    const angle = Math.PI / 2 + perimeter * Math.PI * 2;
    const ray = {
        x: Math.cos(angle),
        y: Math.sin(angle)
    };
    const vertices = shape === "square" ? [
        {
            x: 100,
            y: 100
        },
        {
            x: 900,
            y: 100
        },
        {
            x: 900,
            y: 900
        },
        {
            x: 100,
            y: 900
        }
    ] : [
        {
            x: 500,
            y: 70
        },
        {
            x: 855,
            y: 275
        },
        {
            x: 855,
            y: 725
        },
        {
            x: 500,
            y: 930
        },
        {
            x: 145,
            y: 725
        },
        {
            x: 145,
            y: 275
        }
    ];
    let nearest = null;
    let nearestDistance = Infinity;
    for(let i = 0; i < vertices.length; i += 1){
        const a = vertices[i];
        const b = vertices[(i + 1) % vertices.length];
        const edge = sub(b, a);
        const q = sub(a, CENTER);
        const cross = ray.x * edge.y - ray.y * edge.x;
        if (Math.abs(cross) < 0.00001) continue;
        const t = (q.x * edge.y - q.y * edge.x) / cross;
        const u = (q.x * ray.y - q.y * ray.x) / cross;
        if (t >= 0 && u >= 0 && u <= 1 && t < nearestDistance) {
            nearestDistance = t;
            nearest = add(CENTER, scale(ray, t));
        }
    }
    return nearest ?? CENTER;
}
function boundary(shape, perimeter) {
    if (shape === "circle") {
        const angle = Math.PI / 2 + perimeter * Math.PI * 2;
        return {
            x: 500 + Math.cos(angle) * 410,
            y: 500 + Math.sin(angle) * 410
        };
    }
    return rayBoundary(shape, perimeter);
}
function makeLane(id, shape, startT, endT, order, red = false) {
    return {
        id,
        start: boundary(shape, startT),
        end: boundary(shape, endT),
        order,
        red
    };
}
function makeCircleStage(id, difficulty, pattern, count, reds) {
    const lanes = Array.from({
        length: count
    }, (_, index)=>{
        const start = index / (count * 2);
        return makeLane(`c${id}-${index}`, "circle", start, (start + 0.5) % 1, index, index >= count - reds);
    });
    return assertUniquePhysicalLines({
        id,
        shape: "circle",
        difficulty,
        pattern,
        lanes,
        tutorial: id === 1 ? "発射を押してみよう" : id === 2 ? "赤いボールに ぶつからない タイミングで 発射" : undefined
    });
}
function squareOppositeSideLane(id, direction, value, order, red = false) {
    return direction === "vertical" ? {
        id,
        start: {
            x: value,
            y: 900
        },
        end: {
            x: value,
            y: 100
        },
        order,
        red
    } : {
        id,
        start: {
            x: 100,
            y: value
        },
        end: {
            x: 900,
            y: value
        },
        order,
        red
    };
}
const pointOnEdge = (start, end, offset)=>add(start, scale(sub(end, start), offset));
function hexagonOppositeSideLane(id, direction, offset, order, red = false) {
    const top = {
        x: 500,
        y: 70
    };
    const upperRight = {
        x: 855,
        y: 275
    };
    const lowerRight = {
        x: 855,
        y: 725
    };
    const bottom = {
        x: 500,
        y: 930
    };
    const lowerLeft = {
        x: 145,
        y: 725
    };
    const upperLeft = {
        x: 145,
        y: 275
    };
    if (direction === "horizontal") {
        const y = 275 + 450 * offset;
        return {
            id,
            start: {
                x: 145,
                y
            },
            end: {
                x: 855,
                y
            },
            order,
            red
        };
    }
    if (direction === "downRight") {
        return {
            id,
            start: pointOnEdge(top, upperLeft, offset),
            end: pointOnEdge(bottom, lowerRight, 1 - offset),
            order,
            red
        };
    }
    return {
        id,
        start: pointOnEdge(top, upperRight, offset),
        end: pointOnEdge(bottom, lowerLeft, 1 - offset),
        order,
        red
    };
}
function makePolygonStage(id, shape, difficulty, pattern, count, reds) {
    const playerCount = count - reds;
    const makeLaneForShape = shape === "square" ? (laneId, index, red = false)=>{
        const playerSpecs = [
            [
                "vertical",
                500
            ],
            [
                "horizontal",
                400
            ],
            [
                "vertical",
                320
            ],
            [
                "horizontal",
                600
            ],
            [
                "vertical",
                680
            ],
            [
                "horizontal",
                200
            ],
            [
                "vertical",
                150
            ],
            [
                "horizontal",
                800
            ]
        ];
        const redSpecs = [
            [
                "horizontal",
                300
            ],
            [
                "horizontal",
                500
            ],
            [
                "horizontal",
                700
            ]
        ];
        const [direction, value] = (red ? redSpecs : playerSpecs)[index];
        return squareOppositeSideLane(laneId, direction, value, index + (red ? 20 : 0), red);
    } : (laneId, index, red = false)=>{
        const playerSpecs = [
            [
                "downRight",
                0.5
            ],
            [
                "downLeft",
                0.5
            ],
            [
                "horizontal",
                0.1
            ],
            [
                "downRight",
                0.2
            ],
            [
                "downLeft",
                0.8
            ],
            [
                "horizontal",
                0.9
            ],
            [
                "downRight",
                0.8
            ],
            [
                "downLeft",
                0.2
            ]
        ];
        const redSpecs = [
            [
                "horizontal",
                0.3
            ],
            [
                "horizontal",
                0.5
            ],
            [
                "horizontal",
                0.7
            ]
        ];
        const [direction, offset] = (red ? redSpecs : playerSpecs)[index];
        return hexagonOppositeSideLane(laneId, direction, offset, index + (red ? 20 : 0), red);
    };
    const playerLines = Array.from({
        length: playerCount
    }, (_, index)=>makeLaneForShape(`${shape[0]}${id}-${index}`, index));
    const redLines = Array.from({
        length: reds
    }, (_, index)=>makeLaneForShape(`${shape[0]}${id}-r${index}`, index, true));
    const lanes = [
        ...playerLines,
        ...redLines
    ].sort((a, b)=>a.order - b.order);
    return assertUniquePhysicalLines({
        id,
        shape,
        difficulty,
        pattern,
        lanes
    });
}
const BLUEPRINTS = [
    [
        1,
        "A",
        1,
        0
    ],
    [
        1,
        "B",
        3,
        1
    ],
    [
        1,
        "C",
        4,
        2
    ],
    [
        2,
        "A",
        4,
        0
    ],
    [
        2,
        "B",
        5,
        1
    ],
    [
        2,
        "C",
        6,
        2
    ],
    [
        3,
        "A",
        6,
        0
    ],
    [
        3,
        "B",
        7,
        1
    ],
    [
        3,
        "C",
        8,
        3
    ]
];
const STAGES = [
    ...BLUEPRINTS.map(([difficulty, pattern, count, reds], index)=>makeCircleStage(index + 1, difficulty, pattern, count, reds)),
    ...BLUEPRINTS.map(([difficulty, pattern, count, reds], index)=>makePolygonStage(index + 10, "square", difficulty, pattern, count, reds)),
    ...BLUEPRINTS.map(([difficulty, pattern, count, reds], index)=>makePolygonStage(index + 19, "hexagon", difficulty, pattern, count, reds))
];
function stageIntersections(stage) {
    const intersections = new Map();
    stage.lanes.forEach((lane)=>intersections.set(lane.id, []));
    const addIntersection = (lane, distance, point)=>{
        const existing = intersections.get(lane.id) ?? [];
        if (!existing.some((item)=>Math.abs(item.distance - distance) < 0.5)) {
            existing.push({
                distance,
                point
            });
            existing.sort((a, b)=>a.distance - b.distance);
        }
    };
    for(let first = 0; first < stage.lanes.length; first += 1){
        for(let second = first + 1; second < stage.lanes.length; second += 1){
            const a = stage.lanes[first];
            const b = stage.lanes[second];
            const aVector = sub(a.end, a.start);
            const bVector = sub(b.end, b.start);
            const denominator = cross(aVector, bVector);
            if (Math.abs(denominator) < 0.00001) continue;
            const betweenStarts = sub(b.start, a.start);
            const aProgress = cross(betweenStarts, bVector) / denominator;
            const bProgress = cross(betweenStarts, aVector) / denominator;
            if (aProgress <= 0.001 || aProgress >= 0.999 || bProgress <= 0.001 || bProgress >= 0.999) continue;
            const point = add(a.start, scale(aVector, aProgress));
            addIntersection(a, laneLength(a) * aProgress, point);
            addIntersection(b, laneLength(b) * bProgress, point);
        }
    }
    return intersections;
}
const STAGE_INTERSECTIONS = new Map(STAGES.map((stage)=>[
        stage.id,
        stageIntersections(stage)
    ]));
function periodicCrossingCount(from, to, period, offset) {
    return Math.max(0, Math.floor((to - offset) / period) - Math.floor((from - offset) / period));
}
function intersectionCrossingCount(from, to, lane, intersectionDistance) {
    const len = laneLength(lane);
    const period = len * 2;
    const outward = periodicCrossingCount(from, to, period, intersectionDistance);
    const returning = periodicCrossingCount(from, to, period, period - intersectionDistance);
    return outward + returning;
}
function redPhase(lane, redIndex) {
    const len = laneLength(lane);
    return len * (0.16 + redIndex * 0.23);
}
function freshBalls(stage) {
    let redIndex = 0;
    return stage.lanes.filter((lane)=>lane.red).map((lane)=>{
        const ball = {
            id: `red-${lane.id}`,
            lane,
            red: true,
            phase: redPhase(lane, redIndex),
            distance: 0,
            launched: true
        };
        redIndex += 1;
        return ball;
    });
}
function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
function shapeLabel(shape) {
    return shape === "circle" ? "CIRCLE" : shape === "square" ? "SQUARE" : "HEXAGON";
}
const sweptCollision = (a0, a1, b0, b1)=>{
    const relativeStart = sub(a0, b0);
    const relativeMovement = sub(sub(a1, a0), sub(b1, b0));
    const movement2 = relativeMovement.x ** 2 + relativeMovement.y ** 2;
    const progress = movement2 === 0 ? 0 : clamp(-(relativeStart.x * relativeMovement.x + relativeStart.y * relativeMovement.y) / movement2, 0, 1);
    const closest = add(relativeStart, scale(relativeMovement, progress));
    return {
        hit: closest.x ** 2 + closest.y ** 2 <= (BALL_RADIUS * 2) ** 2,
        progress
    };
};


// One tick advances every lane by exactly four field units.
// The launch times are also sufficient to reconstruct the previous positions.
const STEP = BALL_SPEED * FIXED_STEP;
function createField(index, original=false) {
    const stage = STAGES[index];
    const balls = freshBalls(stage);
    // Only the initial phase of the last red ball changes. Preserve the
    // original challenge as a selectable practice arrangement.
    if (stage.id===27 && !original) balls[2].phase-=.2*laneLength(balls[2].lane);
    return {stage, original, lanes:stage.lanes.filter(l=>!l.red), balls,
        tick:0, cursor:0, status:'ready', impact:null};
}
function fire(field) {
    if (field.status !== 'ready') return;
    const lane = field.lanes[field.cursor++];
    field.balls.push({lane, id: 'player-'+lane.id, red:false, phase:0, distance:0, birth:field.tick});
    if (field.cursor === field.lanes.length) field.status='verify';
}
function advance(field, reflect, crossing) {
    if (field.status !== 'ready' && field.status !== 'verify') return;
    const {balls, stage}=field;
    const prev = balls.map(b=>linePoint(b.lane,b.phase));
    field.tick++;
    const current=balls.map(ball=>{
        const {phase, lane}=ball, len=laneLength(lane);
        ball.phase+=STEP;
        if(!ball.red) ball.distance+=STEP;
        if(reflect && Math.floor(phase/len)!==Math.floor(ball.phase/len))
            reflect(Math.floor(ball.phase/len)%2 ? lane.end : lane.start);
        if(crossing) for(const item of STAGE_INTERSECTIONS.get(stage.id).get(lane.id)) {
            if(intersectionCrossingCount(phase,ball.phase,lane,item.distance)) crossing(item.point);
        }
        return linePoint(lane,ball.phase);
    });
    for (let i=0;i<balls.length;i++) for(let j=i+1;j<balls.length;j++) {
        const hit=sweptCollision(prev[i],current[i],prev[j],current[j]);
        if (!hit.hit) continue;
        field.status='failed';
        const point=k=>add(prev[k],scale(sub(current[k],prev[k]),hit.progress));
        field.impact={i,j,at:scale(add(point(i),point(j)),.5),tick:field.tick-1+hit.progress};
        return;
    }
    const last=balls.at(-1);
    if(field.status==='verify' && last.distance>=laneLength(last.lane)*4) field.status='clear';
}
export {STAGES,INITIAL_RUN,STAGE_INTERSECTIONS,STORAGE_KEY,SIZE,CENTER,BALL_RADIUS,BALL_SPEED,STEP,FIXED_STEP,
    add,sub,scale,clamp,laneLength,linePoint,shapeLabel,formatTime,createField,fire,advance};
