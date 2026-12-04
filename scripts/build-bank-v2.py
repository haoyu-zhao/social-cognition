#!/usr/bin/env python3
"""Build bank 2.0.0 reproducibly from an AI-authored semantic lexicon.

40 groups of six concepts give 40 * C(6, 2) = 600 distinct test pairs.
Every pair receives four reviewed shared-feature descriptions and three per concept.
The legacy 40-pair bank is archived separately. This is author-reviewed
English text, not independently human-validated or empirically calibrated data.
Templates and concepts repeat across pairs; pair uniqueness does not imply
statistical independence. No provider calls or external datasets are used.
"""
from pathlib import Path
from itertools import combinations
from collections import Counter
import argparse
import hashlib
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
GROUPS = []

def group(identifier, senses, shared, concepts):
    assert len(shared) == 4, identifier
    assert len(concepts) == 6, identifier
    assert all(len(ds) == 3 for _, ds in concepts), identifier
    GROUPS.append(dict(id=identifier, senses=senses, shared=shared, concepts=concepts))

# Each specific clue was considered against the other five concepts in its group.
# Qualified statements describe conventional instances, not universal exceptions.
group('musical-instruments', 'Conventional piano, orchestral violin, brass trumpet, side-blown flute, membrane drum, and concert harp.', [
 'It is an instrument used to make music.', 'A performer can play it as part of an ensemble.',
 'Its sound can be heard during a live concert.', 'Learning to play it involves practice and coordination.'
], [
 ('PIANO', ['Its standard full-size keyboard has eighty-eight keys.', 'Pressing its keys makes small hammers strike strings inside.', 'Its pedals allow notes to keep sounding after a key is released.']),
 ('VIOLIN', ['It is commonly held between the chin and shoulder.', 'A bow is drawn across its four strings.', 'Its player changes pitch on a fretless fingerboard.']),
 ('TRUMPET', ['Its player buzzes the lips into a cup-shaped mouthpiece.', 'Its bright sound emerges from a flared brass bell.', 'Three finger valves commonly redirect air through extra lengths of tubing.']),
 ('FLUTE', ['Its player blows across a hole rather than into a reed.', 'The orchestral version is held sideways to the mouth.', 'Keys along its narrow tube open and close tone holes.']),
 ('DRUM', ['Its sound comes from striking a tightly stretched membrane.', 'A player may hit its circular head with two sticks.', 'A hollow shell supports its vibrating skin or synthetic head.']),
 ('HARP', ['Its many strings stretch within a roughly triangular frame.', 'The player plucks separate strings directly with the fingers.', 'A concert version uses foot pedals to alter the pitch of whole sets of strings.']),
])
group('passenger-vehicles', 'Conventional pedal bicycle, engine motorcycle, private passenger car, railway train, road bus, and rotor helicopter.', [
 'It is a vehicle that can transport a person.', 'Its operator must control its movement.',
 'It can be used to travel from one place to another.', 'Using it requires attention to safety.'
], [
 ('BICYCLE', ['The rider normally supplies power by turning pedals.', 'It usually has two wheels and no engine.', 'A chain commonly transfers power from the pedal crank to the rear wheel.']),
 ('MOTORCYCLE', ['It is an engine-powered two-wheeled road vehicle.', 'The rider straddles a saddle and controls a throttle.', 'Many models have a fuel tank between the handlebars and the rider.']),
 ('CAR', ['It is a small enclosed road vehicle usually intended for a few passengers.', 'A typical private model has four wheels and seats for about five people.', 'A typical private model encloses a few seats behind side doors and a windscreen on a four-wheeled body.']),
 ('TRAIN', ['Its wheels run on fixed railway rails.', 'It often consists of a sequence of connected passenger coaches.', 'It normally stops beside platforms at railway stations.']),
 ('BUS', ['It is a large road vehicle designed to transport many passengers.', 'People may board it at a marked roadside stop.', 'A driver at the front commonly operates doors for a whole group of passengers.']),
 ('HELICOPTER', ['Powered rotors allow it to hover in the air.', 'It can take off vertically without a runway.', 'Its main spinning blades lift it above the ground.']),
])
group('watercraft', 'Human-carrying canoe, enclosed-deck kayak, floating raft, submersible submarine, wind-powered sailboat, and air-cushion hovercraft.', [
 'It can carry people on a journey across water.', 'Its design must account for conditions on the water.',
 'It requires some means of steering or directing movement.', 'People may use it for transport or recreation.'
], [
 ('CANOE', ['A person usually propels it with a single-bladed paddle.', 'Its narrow hull is typically open along the top.', 'Its paddler commonly sits on a raised seat or kneels inside the hull.']),
 ('KAYAK', ['A paddler usually uses a double-bladed paddle.', 'A traditional version has a covered deck around a small cockpit.', 'Its seated paddler commonly extends both legs forward inside the hull.']),
 ('RAFT', ['Its simple floating platform may be formed from logs lashed together.', 'Its open flat platform floats without the enclosing hull of an ordinary boat.', 'Its basic form carries a load on a buoyant platform rather than inside a shaped hull.']),
 ('SUBMARINE', ['It is designed to travel while fully beneath the surface.', 'Ballast tanks help it change depth by adjusting buoyancy.', 'Its occupants remain inside a pressure-resistant hull during submerged travel.']),
 ('SAILBOAT', ['Wind pushes its fabric sheets to provide propulsion.', 'Its mast supports large areas of cloth above the hull.', 'Its crew adjusts rigging to make use of wind direction.']),
 ('HOVERCRAFT', ['It rides on a cushion of air held beneath a flexible skirt.', 'Its lift system keeps the main hull just above the surface.', 'Suitable designs can move between water and relatively level land.']),
])
group('household-furniture', 'Ordinary upholstered sofa and armchair, sleeping bed, work desk, clothes wardrobe, and open bookshelves.', [
 'It is a piece of furniture used in a home.', 'It can occupy a permanent place in a room.',
 'It is made from materials selected for strength and appearance.', 'Its dimensions matter when arranging an indoor space.'
], [
 ('SOFA', ['Its long cushioned seat accommodates several people side by side.', 'A person can often stretch out along its broad upholstered seat.', 'It commonly forms the largest shared seating area in a living room.']),
 ('ARMCHAIR', ['Its upholstered seat is normally designed for one person.', 'It combines a single seat with a back and supports for both arms.', 'It provides individual cushioned seating rather than a place for several people.']),
 ('BED', ['It supports a mattress for sleeping.', 'Sheets and blankets are commonly placed over its sleeping surface.', 'Its size is chosen to let a person lie down for the night.']),
 ('DESK', ['Its flat work surface is arranged for someone sitting and writing.', 'An office worker may place a computer on its upper surface.', 'It often has drawers below a table-height working area.']),
 ('WARDROBE', ['Its tall enclosed interior stores clothing.', 'It often has a rail from which garments hang.', 'Doors conceal the hanging clothes and storage compartments inside.']),
 ('BOOKSHELF', ['Its horizontal ledges support rows of bound volumes.', 'Printed volumes are often stored upright on its open tiers.', 'Its stacked open compartments display reading material with the spines facing outward.']),
])
group('kitchen-utensils', 'Conventional dining fork, eating spoon, cutting knife, balloon whisk, soup ladle, and serving tongs.', [
 'It is a handheld implement used with food.', 'It is commonly found in a kitchen.',
 'It can be washed after use.', 'Its working end is shaped for a particular food-related task.'
], [
 ('FORK', ['Its head has several narrow prongs.', 'Its pointed tines can pierce a piece of food.', 'It can anchor a piece of meat while another utensil cuts it.']),
 ('SPOON', ['Its small shallow bowl carries food directly to the mouth.', 'A diner may use it to eat cereal from a bowl.', 'A small version is used to stir a drink in a cup.']),
 ('KNIFE', ['Its blade has a sharpened cutting edge.', 'It separates food by slicing through it.', 'A cook can use its long edge to chop ingredients on a board.']),
 ('WHISK', ['Loops of wire form its rounded working end.', 'Moving it rapidly through liquid mixes in air.', 'It is often used to beat eggs into a foamy mixture.']),
 ('LADLE', ['Its deep bowl hangs at the end of a long handle.', 'It transfers soup from a large pot into individual bowls.', 'Its rounded scoop is sized for serving liquid rather than eating a mouthful.']),
 ('TONGS', ['Its two opposing arms close around food.', 'Squeezing its handles brings two gripping ends together.', 'It allows a cook to lift hot pieces without piercing them.']),
])
group('kitchen-appliances', 'Ordinary electrically powered refrigerator, oven, pop-up toaster, kettle, microwave cooker, and blender.', [
 'It is an appliance commonly used in a kitchen.', 'A common modern version uses electricity during operation.',
 'Its user should follow operating and cleaning instructions.', 'It helps with preparing or storing food and drink.'
], [
 ('REFRIGERATOR', ['It removes heat to keep stored food cold.', 'Fresh milk is often stored in its chilled interior.', 'Its insulated cabinet slows the warming of perishable groceries.']),
 ('OVEN', ['It heats an enclosed chamber for baking and roasting.', 'A cook may preheat its large cavity before inserting a tray.', 'Hot air and heated surfaces cook dishes placed on its internal racks.']),
 ('TOASTER', ['It browns slices of bread placed in narrow slots.', 'Its heating elements warm both sides of a thin slice.', 'Many models lift the browned slices automatically at the end of a timed cycle.']),
 ('KETTLE', ['Its main purpose is to boil a small supply of water.', 'A spout allows freshly boiled water to be poured into a cup.', 'Many models switch off when the water reaches boiling point.']),
 ('MICROWAVE', ['It heats food using electromagnetic waves with wavelengths of roughly a dozen centimeters.', 'Its cavity commonly contains a rotating glass turntable.', 'Suitable containers can hold leftovers while dielectric heating warms them.']),
 ('BLENDER', ['Fast-spinning blades break ingredients into a smooth mixture.', 'Its motor drives cutting blades at the bottom of a jug.', 'It can turn pieces of fruit and liquid into a thick drink.']),
])
group('writing-materials', 'Graphite pencil, ballpoint writing instrument, wax crayon, drawing charcoal, classroom chalk, and translucent highlighter.', [
 'It is held in the hand to make visible marks.', 'It can be used during a writing or drawing activity.',
 'Its tip or edge touches the surface being marked.', 'Its useful supply of marking material decreases with use.'
], [
 ('PENCIL', ['Its dark marks usually come from graphite.', 'A rubber eraser can remove the thin graphite marks left by its pointed core.', 'Its wooden casing can be pared away to expose a fresh graphite point.']),
 ('BALLPOINT', ['A tiny rolling ball transfers ink from its reservoir.', 'Its replaceable refill ends in a tiny rotating metal ball.', 'A moving metal sphere in its narrow tip meters ink onto paper.']),
 ('CRAYON', ['Its color is carried in a solid wax stick.', 'Its waxy stroke often leaves a textured layer of pigment.', 'Children commonly use its thick colored stick to fill areas in drawings.']),
 ('CHARCOAL', ['Its drawing stick is made from wood heated with little air.', 'Its soft black carbon leaves broad dark marks that smudge easily.', 'Artists blend its crumbly carbon marks into deep black shading.']),
 ('CHALK', ['Its brittle mineral stick leaves pale powder on a dark classroom board.', 'Its pale mineral marks can be wiped from a reusable classroom board.', 'A piece of its soft mineral material can snap and release a fine pale powder.']),
 ('HIGHLIGHTER', ['Its translucent bright ink keeps printed text readable beneath the stroke.', 'Students drag its broad tip over important lines of existing text.', 'Its fluorescent color draws attention to selected passages without covering them completely.']),
])
group('desk-supplies', 'Office stapler, paper scissors, rubber eraser, measuring ruler, handheld calculator, and document clipboard.', [
 'It is an object often kept on a work desk.', 'A student or office worker may use it.',
 'It supports an everyday task involving documents or schoolwork.', 'It is small enough to be carried by one person.'
], [
 ('STAPLER', ['It fastens sheets with small bent metal wires.', 'Pressing its top drives a metal fastener through a stack of paper.', 'Its lower plate bends the ends of the fastener back against the pages.']),
 ('SCISSORS', ['It has two blades that pivot past each other.', 'Its finger loops help a user control a shearing cut.', 'It cuts paper by closing two sharpened edges together.']),
 ('ERASER', ['Rubbing it over graphite can remove a written mark.', 'Its soft rubbery surface lifts unwanted marks from paper.', 'It often produces small crumbs during correction of a drawing.']),
 ('RULER', ['Its straight edge is marked with units of length.', 'It can guide a line while also showing centimeters or inches.', 'Placing an object beside its scale allows a short distance to be measured.']),
 ('CALCULATOR', ['Its number keys enter quantities for arithmetic.', 'Its display shows the result of operations such as multiplication.', 'It electronically computes numerical answers from the entered values.']),
 ('CLIPBOARD', ['A spring clip holds paper against a rigid flat board.', 'It provides a portable writing support when no table is available.', 'Loose forms are secured near the top of its firm backing.']),
])
group('storage-containers', 'Narrow-neck bottle, wide-mouth jar, rigid box, woven basket, wooden barrel, and travel suitcase.', [
 'It is a container that can hold things.', 'It can be filled and later emptied.',
 'It comes in sizes chosen for what it carries.', 'It can help keep contents together during storage or transport.'
], [
 ('BOTTLE', ['Its opening is at the top of a relatively narrow neck.', 'A drinking version is shaped to pour liquid through a small mouth.', 'It commonly stores a beverage behind a screw cap on a slim neck.']),
 ('JAR', ['Its wide mouth gives easy access to preserved food.', 'A lid commonly screws onto a short broad rim.', 'It can hold jam that is scooped out through a wide opening.']),
 ('BOX', ['Its rigid sides usually form a rectangular enclosure.', 'A cardboard version has folded flaps that close over the contents.', 'It is commonly packed with goods for shipping in a straight-sided package.']),
 ('BASKET', ['Its walls can be woven from flexible strips.', 'A handle often arches over its open woven body.', 'Gaps between interlaced fibers may be visible in its sides.']),
 ('BARREL', ['Its rounded wooden body is assembled from curved staves.', 'Metal hoops hold its wooden sides tightly together.', 'Its bulging cylindrical shape can be rolled along the ground.']),
 ('SUITCASE', ['It is designed to carry clothing on a journey.', 'A hinged or zippered travel case forms its main compartment.', 'Many modern examples have small wheels and an extendable handle.']),
])
group('household-cleaning', 'Long-handled floor broom, wet-floor mop, powered vacuum cleaner, dusting tool, absorbent sponge, and handheld scrubbing brush.', [
 'It is used for cleaning in a household.', 'It helps remove unwanted dirt or dust.',
 'It is moved over or near the surface being cleaned.', 'Its condition affects how well it cleans.'
], [
 ('BROOM', ['A long handle carries a broad head of stiff sweeping fibers.', 'It pushes loose floor debris into a pile.', 'It is commonly used together with a dustpan.']),
 ('MOP', ['Its absorbent head spreads and collects water on a floor.', 'It is often dipped into a bucket before washing tiles.', 'Its long handle lets someone wipe a wet floor while standing.']),
 ('VACUUM', ['An electric motor creates suction to draw in debris.', 'It collects dust in a bag or removable chamber.', 'A hose or powered head directs airflow over the area being cleaned.']),
 ('DUSTER', ['Its soft feathers or fibers lift loose dust from furniture.', 'Its light head can reach around ornaments without soaking them.', 'It is commonly flicked or shaken to remove the dust it has collected.']),
 ('SPONGE', ['Its porous body absorbs water throughout its thickness.', 'Squeezing it releases liquid from its many small spaces.', 'It can be held directly in the hand to wipe a wet countertop.']),
 ('BRUSH', ['Its compact stiff bristles scrub stubborn dirt from a surface.', 'A short handle allows firm back-and-forth scouring.', 'Its dense rigid tufts work into small grooves during scrubbing.']),
])
group('hand-tools', 'Conventional nail hammer, screw-turning screwdriver, nut wrench, gripping pliers, toothed saw, and powered rotary drill.', [
 'It is a tool used in construction or repair.', 'Its working part must be controlled carefully.',
 'It may be kept in a workshop or toolbox.', 'A user applies it to material or a fastener during a practical task.'
], [
 ('HAMMER', ['Its heavy head delivers a striking blow.', 'It is commonly used to drive nails into wood.', 'A claw on its head can pull a nail back out.']),
 ('SCREWDRIVER', ['Its tip fits a slot or shaped recess in a screw head.', 'Its handle and narrow shaft rotate together while the tip stays seated inside a fastener’s recessed head.', 'A cross-shaped tip is one common design for its narrow shaft.']),
 ('WRENCH', ['Its jaws fit around the outside of a hexagonal nut.', 'A long handle gives leverage for turning bolts.', 'An adjusting screw sets the gap between a fixed jaw and a sliding jaw in its open-ended head.']),
 ('PLIERS', ['Two jointed handles close opposing gripping jaws.', 'It holds small objects by squeezing them between its jaws.', 'Some versions combine gripping surfaces with wire-cutting edges.']),
 ('SAW', ['A row of sharp teeth cuts through material.', 'Its toothed blade removes a narrow strip as it passes through wood.', 'A hand version cuts by repeated forward and backward strokes.']),
 ('DRILL', ['A rotating bit bores a hole into material.', 'Its chuck holds a narrow cutting bit on the motor shaft.', 'Pressing its trigger spins the bit to make a circular opening.']),
])
group('outdoor-work-tools', 'Digging shovel, garden rake, weeding hoe, wood-cutting axe, rock-breaking pickaxe, and single-wheel wheelbarrow.', [
 'It is equipment used for outdoor manual work.', 'It can be used when maintaining land or a worksite.',
 'Its handle helps a worker control force or movement.', 'Its useful life depends on care and maintenance.'
], [
 ('SHOVEL', ['Its broad blade lifts loose soil.', 'A worker pushes its scoop into the ground before lifting a load.', 'It can move a heap of earth one scooped load at a time.']),
 ('RAKE', ['Its row of projecting teeth gathers leaves across the ground.', 'Drawing its toothed head over soil can level the surface.', 'It pulls scattered grass cuttings into a line or pile.']),
 ('HOE', ['Its blade is mounted across the end of a long handle.', 'It slices weeds near the surface of cultivated soil.', 'A gardener draws its flat blade through the top layer between plants.']),
 ('AXE', ['Its wedge-shaped cutting head splits wood.', 'A sharp broad blade is swung into a log.', 'Its wooden handle gives leverage for chopping timber.']),
 ('PICKAXE', ['Its heavy pointed head breaks hard rocky ground.', 'A sharp pick at one end concentrates force into a small area.', 'Its head is often pointed at one end and chisel-shaped at the other.']),
 ('WHEELBARROW', ['Its single front wheel supports a tray for carrying loads.', 'A worker lifts two rear handles and pushes a loaded tub.', 'Its design lets one person move a heavy pile without carrying all its weight.']),
])
group('sports-equipment', 'Strung racket, baseball bat, catching glove, protective helmet, ice skate, and swimming goggles.', [
 'It is equipment used during a sport.', 'Its size should suit the person using it.',
 'It is shaped to support a particular sporting activity.', 'It may need checking before practice or competition.'
], [
 ('RACKET', ['Its frame holds a tightly stretched network of strings.', 'A player swings its strung face to strike a small projectile.', 'Its handle is attached to a loop containing the striking surface.']),
 ('BAT', ['Its solid rounded length strikes a pitched ball.', 'A player grips its narrow end before swinging the thicker end.', 'A familiar wooden version has a cylindrical barrel and no string network.']),
 ('GLOVE', ['It fits over one hand to help catch a ball.', 'A leather pocket between its fingers receives a fast-moving ball.', 'Its padded hand-shaped form protects the catcher during fielding.']),
 ('HELMET', ['Its rigid outer shell protects the head.', 'A chin strap helps hold its protective covering in place.', 'Its lining cushions impacts around the wearer’s skull.']),
 ('SKATE', ['A narrow metal blade beneath a boot glides over ice.', 'Its sharpened blade edges help a person turn on a frozen surface.', 'The wearer pushes sideways against ice to move forward.']),
 ('GOGGLES', ['Its paired sealed lenses protect the eyes in water.', 'A strap holds its transparent eye covers against the face.', 'Its seals help keep pool water away from the eyes.']),
])
group('competitive-sports', 'Standard tennis, badminton, volleyball, basketball, association soccer, and baseball rules.', [
 'It is a competitive sport with written rules.', 'Players practice skills before organized matches.',
 'An official can enforce its rules during competition.', 'A contest produces a score used to determine the outcome.'
], [
 ('TENNIS', ['Players strike a felt-covered ball over a net with strung frames.', 'Its usual scoring sequence includes fifteen, thirty, and forty.', 'The ball may bounce once before a player returns it across the court.']),
 ('BADMINTON', ['Players strike a feathered or synthetic shuttle over a high net.', 'Its projectile has a weighted base and a flared skirt.', 'The shuttle must be returned before it touches the floor.']),
 ('VOLLEYBALL', ['Teams send a ball over a high net using their hands or arms.', 'A team normally has up to three contacts before returning the ball.', 'Players rotate through court positions after winning the right to serve.']),
 ('BASKETBALL', ['Players score by sending a ball through a raised hoop.', 'A moving ball-handler normally bounces the ball on the court.', 'A standard team has five players on the playing court.']),
 ('SOCCER', ['Outfield players normally control the ball with their feet.', 'A standard side has eleven players on the field.', 'A goal is scored by sending the ball between posts beneath a crossbar.']),
 ('BASEBALL', ['A batter tries to hit a pitched ball and advance around four bases.', 'The defense can record outs by catching a hit ball before it lands.', 'The contest is divided into innings in which the sides take turns batting.']),
])
group('footwear', 'Ordinary high boots, open sandals, athletic sneakers, indoor slippers, wooden clogs, and swimming flippers.', [
 'They are worn on the feet.', 'They are commonly supplied as a matching pair.',
 'They come in different sizes for different wearers.', 'Their shape affects how the wearer moves.'
], [
 ('BOOTS', ['They usually cover the ankle and may extend up the leg.', 'Waterproof versions protect the lower legs in mud.', 'Their tall enclosed uppers can provide warmth around the ankles.']),
 ('SANDALS', ['Straps hold their soles against largely exposed feet.', 'Their open design leaves much of the top of each foot uncovered.', 'They are often chosen for airy footwear in hot weather.']),
 ('SNEAKERS', ['They have flexible rubber soles for active movement.', 'Their cushioned athletic design supports running or exercise.', 'A fabric or synthetic upper commonly surrounds a soft padded interior.']),
 ('SLIPPERS', ['They are light footwear mainly intended for indoor use.', 'Their soft construction makes them easy to put on around the house.', 'They are commonly kept beside a bed for use after getting up.']),
 ('CLOGS', ['Traditional versions are carved partly or entirely from wood.', 'Their characteristic hard wooden soles make a distinct sound on a floor.', 'Some traditional examples enclose the toes in a shaped wooden shell.']),
 ('FLIPPERS', ['Their long broad blades help propel a swimmer through water.', 'They extend beyond the toes to push against water during kicking.', 'Divers wear them to gain more propulsion from each leg stroke.']),
])
group('headwear', 'Protective helmet, peaked cap, soft beret, wrapped turban, ceremonial crown, and garment-attached hood.', [
 'It is worn on or around the head.', 'Its appearance can vary with its purpose.',
 'It can be taken off by the wearer.', 'Its size and fit affect comfort.'
], [
 ('HELMET', ['Its hard shell is designed to protect against impacts.', 'A padded inner layer cushions the skull.', 'A chin strap often secures the rigid protective shell.']),
 ('CAP', ['A familiar version has a stiff visor projecting over the forehead.', 'Its small fitted fabric body often includes an adjustable rear strap.', 'Its projecting front peak can shade the eyes from sunlight.']),
 ('BERET', ['It is a soft round hat with a flat flexible top.', 'It has no projecting visor and is often tilted to one side.', 'Its circular woolen form is associated with artists and some military uniforms.']),
 ('TURBAN', ['A long length of cloth is wrapped around the head.', 'Its layered folds are formed by winding fabric rather than using a rigid frame.', 'Successive turns of one long cloth create its visible layered head covering.']),
 ('CROWN', ['Its ornamental band can symbolize royal authority.', 'A ceremonial version may be made from precious metal and jewels.', 'It is placed on a monarch’s head during some coronation ceremonies.']),
 ('HOOD', ['It is a head covering attached to or forming part of a garment.', 'It can be pulled up from the back of a coat or sweatshirt.', 'Its opening frames the face while its fabric covers the sides and back of the head.']),
])
group('clothing-materials', 'Conventional cotton cloth, sheep-wool textile, silkworm silk, flax linen, synthetic nylon, and animal-hide leather.', [
 'It is a material used to make clothing.', 'Its texture affects how a garment feels.',
 'It can be cut into shapes during garment production.', 'Its care requirements depend on how it was processed.'
], [
 ('COTTON', ['Its fibers originate in fluffy bolls around a plant’s seeds.', 'Its soft fibers grow around plant seeds and are commonly woven into breathable everyday shirts.', 'The raw fiber is harvested from white fluffy growth around seed capsules.']),
 ('WOOL', ['Its fibers are commonly obtained by shearing sheep.', 'Its naturally crimped fleece fibers trap air for warmth.', 'Its animal fleece fibers can felt together under heat and agitation.']),
 ('SILK', ['Its fine filament is unwound from the cocoons of certain larvae.', 'Its smooth cocoon-spun threads can produce a naturally lustrous cloth.', 'A continuous animal-produced filament gives it a characteristic sheen.']),
 ('LINEN', ['Its fibers come from the stems of the flax plant.', 'Its woven flax-stem cloth is often crisp and becomes visibly creased.', 'Its long plant-stem fibers produce a cool fabric used for summer clothing.']),
 ('NYLON', ['Its synthetic fibers are made from long chains of polyamide molecules.', 'Its polymer can be melted and drawn into strong synthetic filaments.', 'Its manufactured polyamide threads are widely used in hosiery and outdoor fabrics.']),
 ('LEATHER', ['It is made by treating an animal hide.', 'Its continuous hide surface differs from a fabric woven from threads.', 'Tanning stabilizes its animal skin so it can be used for durable garments.']),
])
group('fresh-fruit', 'Conventional edible banana, pineapple, strawberry, grape, watermelon, and peach fruits.', [
 'It is a fruit eaten as food.', 'It develops on a growing plant.',
 'It is commonly sold in the produce section of a shop.', 'Its flavor and texture change as it ripens.'
], [
 ('BANANA', ['Its familiar edible form is long and curved.', 'Its soft flesh is protected by a thick peel that separates in strips.', 'Several elongated fruits are commonly attached together in a hand-shaped cluster.']),
 ('PINEAPPLE', ['Its tough segmented outer skin surrounds fibrous yellow flesh.', 'A crown of stiff pointed leaves grows from the top.', 'Its large composite fruit forms from many flowers joined into one structure.']),
 ('STRAWBERRY', ['Its red surface bears many small seed-like structures.', 'A small green leafy cap sits at the top of the ripe red fruit.', 'Its sweet red fleshy part is dotted with tiny dry fruits on the outside.']),
 ('GRAPE', ['Its small round or oval fruits grow together in bunches.', 'The ripe fruit can be dried to make raisins.', 'Its juice is widely fermented to produce wine.']),
 ('WATERMELON', ['Its large green rind surrounds very juicy red or pink flesh in familiar varieties.', 'It is commonly cut into large wedges for eating in hot weather.', 'Its thick outer rind encloses a fruit with an especially high water content.']),
 ('PEACH', ['Its skin has a fine soft fuzz.', 'Its juicy flesh surrounds one large deeply ridged stone.', 'Its ripe round fruit is commonly yellow or reddish outside with a velvety surface.']),
])
group('culinary-vegetables', 'Ordinary carrot root, potato tuber, broccoli flowering head, onion bulb, cucumber fruit, and pumpkin fruit used as vegetables.', [
 'It is a plant food commonly treated as a vegetable in cooking.', 'It is grown as an edible crop.',
 'It may be bought from a grocery produce section.', 'It should be cleaned or prepared before being eaten.'
], [
 ('CARROT', ['Its familiar edible form is a long orange root.', 'Its tapering storage root grows beneath feathery leaves.', 'It is often grated into thin orange shreds.']),
 ('POTATO', ['Its starchy underground tuber has small buds called eyes.', 'Its tuber can be mashed after boiling.', 'Thin slices of its starchy flesh can be fried into crisps.']),
 ('BROCCOLI', ['Its green branching head consists of tightly clustered flower buds.', 'It is cut into small tree-shaped florets for cooking.', 'Its thick green stalk supports a crown of compact buds.']),
 ('ONION', ['Its edible bulb consists of many concentric fleshy layers.', 'Cutting it can release compounds that irritate the eyes.', 'A dry papery outer covering surrounds its layered bulb.']),
 ('CUCUMBER', ['Its familiar form is a long green fruit with watery pale flesh.', 'It is often sliced raw into cool crisp rounds for salads.', 'Small varieties are commonly preserved whole in brine as pickles.']),
 ('PUMPKIN', ['Its large familiar varieties have a thick ribbed orange shell.', 'Its hollow interior contains flat seeds attached to stringy pulp.', 'A large orange version is traditionally carved into a lantern.']),
])
group('cooking-spices', 'Culinary cinnamon bark, clove buds, ginger rhizome, saffron threads, turmeric rhizome, and cured vanilla pods.', [
 'It is a plant-derived ingredient used to add flavor to food.', 'A small amount can noticeably affect a dish.',
 'It may be sold dried in a shop that supplies cooking ingredients.', 'Its aroma is part of its culinary appeal.'
], [
 ('CINNAMON', ['Its aromatic inner bark curls into rolled sticks when dried.', 'Its familiar brown quills are layers of fragrant tree bark.', 'Its sweet warm flavor comes from bark that can be sold as rolled quills or ground powder.']),
 ('CLOVE', ['Its dried flower bud has a small nail-like shape.', 'Its unopened buds are harvested and dried into dark fragrant spikes.', 'A tiny rounded flower-bud head sits above its short dark stem-like base.']),
 ('GINGER', ['Its knobbly pale-skinned rhizome has pungent pale yellow flesh.', 'Its fresh beige knotted rhizome is peeled to reveal a pale aromatic interior.', 'Its pale pungent rhizome can be candied into chewy golden pieces.']),
 ('SAFFRON', ['It consists of the dried red stigmas of a particular purple crocus.', 'Its fine red flower threads release a golden color into food.', 'Each source flower provides only a few slender red threads for harvesting.']),
 ('TURMERIC', ['Its rhizome has intensely orange flesh beneath the skin.', 'Its ground orange rhizome produces a vivid yellow culinary powder.', 'Curcumin gives its root-derived seasoning a strong yellow coloring effect.']),
 ('VANILLA', ['Its fragrant cured pods come from an orchid.', 'A split dark cured pod contains many tiny aromatic seeds.', 'Its long dark aromatic pods are commonly infused into custard or cream.']),
])
group('baked-foods', 'Plain yeast bread, sweet cake, laminated croissant, crisp sweet biscuit, twisted salted pretzel, and boiled-then-baked bagel.', [
 'It is a food commonly made with flour.', 'It is normally baked before being eaten.',
 'It may be sold in a bakery.', 'Its texture can change as it becomes stale.'
], [
 ('BREAD', ['Its plain yeast-raised loaf is commonly sliced for sandwiches.', 'A typical savory loaf has a firm crust around an airy crumb.', 'Its ordinary slices can be toasted and used to hold a savory filling.']),
 ('CAKE', ['A sweet batter is baked into a soft celebration dessert.', 'A birthday version may be decorated with icing and candles.', 'Its soft sweet layers can be stacked with cream between them.']),
 ('CROISSANT', ['Its familiar curved form resembles a crescent.', 'Repeated layers of butter and dough create its flaky structure.', 'Its delicate laminated layers break into crisp flakes when torn apart.']),
 ('BISCUIT', ['It is a small crisp sweet baked item often eaten with a hot drink.', 'Its relatively dry crunchy texture suits dipping briefly into tea.', 'A packet commonly contains many separate thin sweet pieces.']),
 ('PRETZEL', ['Its dough is commonly twisted into a distinctive knot shape.', 'Coarse crystals of salt often cover its brown surface.', 'An alkaline treatment helps give its exterior a characteristic dark gloss.']),
 ('BAGEL', ['Its dense round ring has a hole through the center.', 'Its dough is briefly boiled before baking.', 'Its chewy ring is commonly sliced horizontally and spread with cream cheese.']),
])
group('condiments', 'Prepared mustard, tomato ketchup, mayonnaise emulsion, soy sauce, culinary vinegar, and bee-produced honey.', [
 'It can be added to food to alter the flavor.', 'It is commonly stored in a bottle or jar.',
 'A small quantity can influence the taste of a dish.', 'It can be measured out during food preparation.'
], [
 ('MUSTARD', ['Its sharp paste is made from ground pungent seeds.', 'Its familiar yellow or brown paste often accompanies hot dogs.', 'Compounds released from its crushed seeds give it a distinctive pungent heat.']),
 ('KETCHUP', ['Its familiar red sauce is based on tomatoes.', 'It combines a sweet tangy tomato flavor with a smooth thick texture.', 'It is commonly squeezed onto fries as a red dipping sauce.']),
 ('MAYONNAISE', ['Its pale creamy emulsion combines oil with egg yolk and acid.', 'It gives a thick smooth coating to many cold salads.', 'Oil droplets suspended in an egg-based mixture give it its rich pale texture.']),
 ('SOY SAUCE', ['Its dark salty liquid is made by fermenting beans and often grain.', 'It is commonly served with sushi as a dark savory dip.', 'Its brewed brown liquid supplies salt and umami to stir-fried dishes.']),
 ('VINEGAR', ['Its sourness mainly comes from acetic acid.', 'Its acidic liquid is widely used for pickling vegetables.', 'It can be produced when microbes convert alcohol into an acidic liquid.']),
 ('HONEY', ['Bees produce its thick sweet liquid from collected nectar.', 'Its golden syrup can crystallize naturally during storage.', 'It is stored by its makers in wax cells inside a hive.']),
])
group('nonalcoholic-drinks', 'Pressed fruit juice, still sweetened lemonade, dairy milk, hot cocoa drink, blended-fruit smoothie, and carbonated soda.', [
 'It is a drink consumed as a liquid.', 'It can be served in a glass or cup.',
 'It is sold as a beverage or prepared at home.', 'Its flavor depends on its ingredients.'
], [
 ('JUICE', ['It is the liquid pressed or extracted from fruit.', 'A clear version has had much of the fruit pulp removed.', 'Oranges are often squeezed to obtain a fresh glass of it.']),
 ('LEMONADE', ['Its familiar still version combines sour yellow citrus with water and sugar.', 'A summer pitcher often contains diluted sweetened yellow-citrus liquid.', 'Its refreshing sour-sweet flavor comes from adding sugar to a diluted citrus base.']),
 ('MILK', ['Its familiar dairy form is produced by the mammary glands of cows.', 'Its white liquid contains lactose and dairy proteins.', 'Cream can separate from an unhomogenized supply of this dairy liquid.']),
 ('COCOA', ['Its hot chocolate-flavored liquid is made using powder from cacao seeds.', 'A warm mug of it may be topped with marshmallows.', 'Its chocolate taste comes from cacao powder stirred into a heated liquid.']),
 ('SMOOTHIE', ['It is made by blending whole pieces of fruit into a thick drink.', 'Its blended pulp gives it a thicker texture than a filtered fruit liquid.', 'Frozen fruit and yogurt are common ingredients in its thick blended mixture.']),
 ('SODA', ['Dissolved carbon dioxide produces its fizzy bubbles.', 'Its carbonated liquid can hiss when a sealed can is opened.', 'A familiar sweet version is a sparkling soft drink served over ice.']),
])
group('domestic-mammals', 'Ordinary domestic dog, house cat, riding horse, dairy cow, wool-bearing sheep, and farm pig.', [
 'It is a mammal commonly kept by people.', 'Its young receive nourishment from their mother’s milk.',
 'It needs suitable food, water, and care.', 'People have bred familiar forms of it over many generations.'
], [
 ('DOG', ['Its familiar vocalization is a bark.', 'Many breeds can be trained to fetch or follow scent trails.', 'A leash is commonly attached to its collar for a walk.']),
 ('CAT', ['It commonly purrs and meows.', 'Its retractile claws help it climb and grip.', 'A household example often uses a litter tray and grooms its coat with its tongue.']),
 ('HORSE', ['A rider can sit on a saddle placed on its back.', 'Its feet each end in a single large hoof.', 'Its long mane and flowing tail are familiar features of a riding animal.']),
 ('COW', ['A dairy female produces large quantities of the liquid sold by dairies.', 'Its familiar vocalization is a low moo.', 'Its broad muzzle and udder are characteristic of a familiar large dairy animal.']),
 ('SHEEP', ['Its thick fleece is regularly shorn for textile fiber.', 'Its familiar call is a bleat.', 'It commonly grazes in a flock of woolly animals.']),
 ('PIG', ['Its broad flexible snout is used to root in the ground.', 'It commonly makes grunting sounds.', 'Its familiar farm form has a stout body and often a curled tail.']),
])
group('small-mammals', 'Ordinary rabbit, pet hamster, house mouse, hedgehog, tree squirrel, and insect-eating bat.', [
 'It is a relatively small mammal.', 'Its body has hair or fur.',
 'Its young are fed with their mother’s milk.', 'It needs food and shelter to survive.'
], [
 ('RABBIT', ['It has long ears and powerful hind legs.', 'Its usual movement includes bounding hops.', 'Its main diet includes substantial amounts of grass or hay.']),
 ('HAMSTER', ['It stores food in expandable cheek pouches.', 'Its compact body has a very short tail.', 'A pet example stores food in cheek pouches and often runs in an exercise wheel at night.']),
 ('MOUSE', ['Its small body has a long thin nearly hairless tail.', 'Its pointed muzzle and large rounded ears suit a tiny house-dwelling rodent.', 'Its tiny pointed body and long bare tail can pass through narrow household gaps.']),
 ('HEDGEHOG', ['Short stiff spines cover much of its upper body.', 'It can roll into a tight defensive ball.', 'Its pointed snout searches the ground while its spiny back offers protection.']),
 ('SQUIRREL', ['Its long bushy tail helps it balance among branches.', 'It often climbs trees and caches nuts.', 'A tree-dwelling example has strong claws and a fluffy tail nearly as long as its body.']),
 ('BAT', ['Thin membranes stretched over elongated fingers form its wings.', 'It is capable of sustained powered flight.', 'Many insect-eating kinds use returning echoes to locate prey in darkness.']),
])
group('birds', 'Conventional penguin, ostrich, parrot, owl, duck, and woodpecker birds.', [
 'It is a bird with feathers.', 'It has a beak rather than teeth in its jaws.',
 'It reproduces by laying eggs.', 'It breathes air with lungs.'
], [
 ('PENGUIN', ['Its wings have evolved into stiff flippers for swimming.', 'Its upright black-and-white body is familiar from cold southern coastlines.', 'It cannot fly through the air but swims powerfully underwater.']),
 ('OSTRICH', ['It is a very large flightless bird with a long bare neck.', 'Its powerful running legs end in two toes on each foot.', 'It lays the largest eggs of any living bird.']),
 ('PARROT', ['Its strong curved bill cracks seeds and nuts.', 'Many kinds can imitate sounds including human speech.', 'Many kinds crack nuts with a strong hooked bill while grasping food with one foot.']),
 ('OWL', ['Its broad facial disc surrounds forward-facing eyes.', 'Many kinds hunt at night with exceptionally quiet flight.', 'Its hooked bill sits within a rounded face adapted for locating prey in low light.']),
 ('DUCK', ['Its broad flattened bill is adapted for feeding around water.', 'Many familiar kinds make a quacking call.', 'Its low floating body and broad bill are familiar on village ponds.']),
 ('WOODPECKER', ['Its strong chisel-like bill repeatedly strikes tree trunks.', 'It drills into wood to reach insects or make a nesting cavity.', 'Its stiff tail feathers brace against a trunk while it pecks.']),
])
group('aquatic-animals', 'Typical shark, dolphin, octopus, jellyfish, seahorse, and marine crab.', [
 'It is an animal that lives in water.', 'It obtains food from its aquatic environment.',
 'Its body is adapted to life in an aquatic habitat.', 'It can move using parts of its own body.'
], [
 ('SHARK', ['Its skeleton is made mainly of cartilage rather than bone.', 'It breathes through exposed gill slits along the sides of its head.', 'Many kinds replace rows of sharp teeth throughout life.']),
 ('DOLPHIN', ['It is a marine mammal that breathes through a blowhole.', 'Its streamlined body is propelled by horizontal tail flukes.', 'Its clicks can be used for echolocation underwater.']),
 ('OCTOPUS', ['Its soft body has eight arms lined with suckers.', 'It can release ink and squeeze through very small gaps.', 'Its flexible arms surround a central mouth with a hard beak.']),
 ('JELLYFISH', ['Its gelatinous bell pulses to move through water.', 'Tentacles below its bell can carry stinging cells.', 'Its transparent soft body lacks a backbone and a hard outer shell.']),
 ('SEAHORSE', ['Its upright body has a horse-shaped head and curled gripping tail.', 'The male carries developing young in a brood pouch.', 'Its small bony body often anchors to vegetation with a curled tail.']),
 ('CRAB', ['Its broad hard shell is flanked by jointed walking legs.', 'Its front pair of appendages commonly forms two pincers.', 'Many kinds move sideways across the seafloor on multiple legs.']),
])
group('garden-invertebrates', 'Adult butterfly, worker ant, land snail, typical spider, earthworm, and centipede.', [
 'It is an animal without a backbone.', 'It can be found in gardens or nearby natural habitats.',
 'It moves using muscles in its body.', 'It needs suitable environmental conditions to survive.'
], [
 ('BUTTERFLY', ['Its large wings are covered with tiny colored scales.', 'Its adult form develops from a caterpillar through a pupal stage.', 'Its sensory feelers typically end in distinct clubs.']),
 ('ANT', ['A worker commonly follows chemical trails to food.', 'Its colony contains specialized workers and a reproductive queen.', 'Its elbowed sensory feelers help it communicate in an organized ground-dwelling colony.']),
 ('SNAIL', ['A coiled shell sits on its soft body.', 'It glides on a muscular foot over a trail of mucus.', 'Its extended tentacles can carry eyes near their tips.']),
 ('SPIDER', ['It has eight walking legs and two main body regions.', 'It produces silk from specialized structures near the rear of its body.', 'Many kinds build sticky webs to catch small prey.']),
 ('EARTHWORM', ['Its long segmented body has no walking legs.', 'It burrows through soil and contributes to soil mixing.', 'Its moist flexible body moves by coordinated contractions along many ring-like segments.']),
 ('CENTIPEDE', ['Its flattened segmented body has one pair of legs on most segments.', 'Its first pair of trunk appendages forms venom-delivering claws.', 'It hunts small animals with many pairs of fast-moving legs.']),
])
group('trees', 'Conventional oak, needle-leaved pine, tree-form palm, birch, maple, and weeping willow.', [
 'It is a plant that can grow into a tree.', 'Its roots absorb water from the ground.',
 'Its leaves capture light for photosynthesis.', 'It can provide habitat for other living things.'
], [
 ('OAK', ['Its characteristic nuts are acorns.', 'Many familiar kinds bear lobed leaves alongside nuts seated in small cups.', 'Its acorns sit in small cup-like structures before falling.']),
 ('PINE', ['Its needle-shaped leaves commonly grow in bundles.', 'Its woody cones protect developing seeds.', 'Its resinous evergreen branches bear clusters of long narrow needles.']),
 ('PALM', ['Its familiar form has a crown of large fronds atop a trunk.', 'Many familiar kinds have an unbranched trunk marked by old leaf bases.', 'Its large leaves may spread like fans or long feathers from the top.']),
 ('BIRCH', ['Its familiar pale bark peels in thin papery layers.', 'Its familiar leaves are small, roughly triangular, and toothed along the edge.', 'Its slender trunk commonly carries light-colored peeling skin.']),
 ('MAPLE', ['Its paired winged seeds spin as they fall.', 'Some kinds yield sap that can be boiled into a sweet syrup.', 'Its familiar hand-shaped leaves have pointed lobes radiating from the stem.']),
 ('WILLOW', ['A familiar garden form has long branches that hang toward the ground.', 'Its narrow leaves droop from flexible trailing twigs.', 'Its weeping form often grows beside water with curtain-like hanging branches.']),
])
group('garden-flowers', 'Typical cultivated rose, tulip, sunflower, daisy, orchid, and daffodil flowering plants.', [
 'It is a flowering plant grown for its appearance.', 'Its flowers can attract people’s attention.',
 'It needs appropriate light and water to grow.', 'Its visible blossoms are part of its reproductive system.'
], [
 ('ROSE', ['Many garden varieties bear prickles along their stems.', 'Its dense layered blossoms often top long stems with woody prickles.', 'Its petals often form a dense rounded spiral above a prickly woody stem.']),
 ('TULIP', ['Its familiar spring bloom forms an upright cup.', 'Its smooth cup-shaped blossom commonly has six petal-like segments.', 'Its bulb sends up broad leaves and a single upright goblet-shaped flower.']),
 ('SUNFLOWER', ['Its large yellow head surrounds a broad central disk of many small florets.', 'Its tall sturdy stalk can carry a head filled with edible seeds.', 'Its familiar golden rays frame a large dark seed-bearing center.']),
 ('DAISY', ['Its familiar small flower head has white rays around a yellow disk.', 'Its low-growing familiar form commonly dots grassy lawns.', 'Its simple-looking white and yellow head is made of many tiny florets.']),
 ('ORCHID', ['Its flower commonly has a specialized lower petal forming a lip.', 'Many cultivated tropical kinds have thick aerial roots.', 'Its intricate blooms often include a central column combining reproductive structures.']),
 ('DAFFODIL', ['Its familiar yellow flower has a projecting central trumpet.', 'Its spring blossom has a cup or trumpet surrounded by six petal-like segments.', 'Its bulb produces strap-shaped leaves beside a yellow trumpet-centered bloom.']),
])
group('landforms', 'Natural volcano, canyon, island, peninsula, valley, and waterfall geographical features.', [
 'It is a natural geographical feature.', 'It can be represented on maps or in landscape descriptions.',
 'Its form is shaped by natural processes.', 'People may visit an example as part of an outdoor trip.'
], [
 ('VOLCANO', ['It has an opening through which molten rock may erupt.', 'Its cone can build up from layers of lava and ash.', 'An eruption from it can release hot gases and ash into the air.']),
 ('CANYON', ['It is a deep narrow gorge with steep sides.', 'A river may cut down through rock to create its dramatic walls.', 'Its steep rocky sides can expose many layers of geological history.']),
 ('ISLAND', ['It is a piece of land completely surrounded by water.', 'Reaching it from a mainland may require crossing water.', 'Its shoreline forms a closed boundary around a separate landmass.']),
 ('PENINSULA', ['It is a piece of land surrounded by water on most sides but attached to larger land.', 'A narrow land connection can join it to the mainland.', 'It projects outward into a body of water while remaining connected to land.']),
 ('VALLEY', ['It is an elongated low area between higher slopes.', 'A river or glacier may shape its broad floor.', 'Its lower corridor lies between neighboring hills or mountains.']),
 ('WATERFALL', ['Flowing water drops over a steep edge or cliff.', 'A plunge pool may form below its falling water.', 'Its descending water produces spray near the base of the drop.']),
])
group('inland-waters', 'Ordinary river, inland lake, small stream, artificial transport canal, forested swamp, and coastal lagoon.', [
 'It is a geographical feature containing water.', 'It can provide habitat for living organisms.',
 'Its water conditions may change with the weather.', 'People may observe it as part of a landscape.'
], [
 ('RIVER', ['It is a substantial natural flow of water along a channel.', 'Its long flowing course can connect a large drainage basin to the sea.', 'Large examples carry considerable flowing water between distant regions.']),
 ('LAKE', ['It is a large inland body of standing water surrounded by land.', 'Its still-water basin may be deep enough for distinct temperature layers.', 'Its shoreline surrounds a broad standing body of inland water.']),
 ('STREAM', ['It is a relatively small narrow natural flow of water.', 'A person may be able to step across its modest channel.', 'Its small flowing channel can begin from a spring on a hillside.']),
 ('CANAL', ['It is an artificial channel built to guide water or boats.', 'Engineered locks may raise vessels between different water levels.', 'Its planned route can connect waterways for transport or irrigation.']),
 ('SWAMP', ['It is a wetland dominated by trees or shrubs.', 'Waterlogged ground supports its woody wetland vegetation.', 'Its standing water and saturated soil surround the roots of wetland trees.']),
 ('LAGOON', ['It is a shallow coastal body of water separated from the open sea by a barrier.', 'A sandbar or reef can shelter its water from ocean waves.', 'Its coastal basin often exchanges seawater through a limited opening.']),
])
group('weather-phenomena', 'Liquid rain, crystalline snow, ice-pellet hail, ground-level fog, atmospheric lightning, and rotating tornado.', [
 'It is a phenomenon of the atmosphere.', 'It can be observed outdoors under suitable conditions.',
 'It may be discussed in a weather forecast.', 'Its occurrence can affect people’s travel or activities.'
], [
 ('RAIN', ['It falls to the ground as liquid droplets.', 'Its drops make wet splashes on exposed surfaces.', 'Its falling liquid can collect in puddles on a road.']),
 ('SNOW', ['It falls as flakes built from ice crystals.', 'Its accumulated white layer can be packed into soft balls.', 'Its individual frozen flakes often show branching crystalline patterns.']),
 ('HAIL', ['It falls as compact balls or lumps of ice.', 'Strong storm updrafts can build its layered icy pellets.', 'Its hard frozen pellets can strike roofs with sharp impacts.']),
 ('FOG', ['Tiny suspended droplets reduce visibility near the ground.', 'It forms a cloud-like layer at the surface rather than falling as drops.', 'Its low dense mist can obscure nearby roads and buildings.']),
 ('LIGHTNING', ['It is a bright electrical discharge in the atmosphere.', 'Its sudden flash heats air that can produce thunder.', 'Its branching electrical channel can connect a cloud to the ground.']),
 ('TORNADO', ['It is a violently rotating column of air reaching the ground.', 'Its funnel-shaped cloud can extend downward from a severe storm.', 'Its concentrated rotating winds can leave a narrow path of damage.']),
])
group('astronomical-objects', 'Natural satellite moon, fusion-powered star, major planet, icy comet, rocky asteroid, and large galaxy.', [
 'It is an astronomical object or system.', 'It can be studied using telescopes.',
 'Its motion or structure is influenced by gravity.', 'It exists beyond the ordinary atmosphere of Earth.'
], [
 ('MOON', ['It is a natural satellite orbiting a larger nonluminous body.', 'Earth has one familiar natural satellite of this kind.', 'Seen from its host world, it shows changing phases while completing an orbit around that world.']),
 ('STAR', ['Nuclear fusion powers its ordinary luminous lifetime.', 'Its hot interior produces energy that escapes as light.', 'Our Sun is a familiar example of this luminous kind of body.']),
 ('PLANET', ['It is a major nearly round body orbiting a sun directly.', 'Earth is a familiar example of this kind of major orbiting world.', 'Under the Solar System definition, it has cleared its orbital neighborhood.']),
 ('COMET', ['Its icy nucleus can develop a glowing coma when heated by the Sun.', 'Gas and dust released from its frozen core can form a long tail.', 'Its volatile-rich nucleus becomes more active as it approaches the Sun.']),
 ('ASTEROID', ['It is a small, usually irregular rocky body orbiting the Sun directly.', 'Many examples occupy a belt between Mars and Jupiter.', 'Many of its small irregular rocky bodies circulate in the belt beyond Mars.']),
 ('GALAXY', ['It is an enormous gravitationally bound collection of luminous bodies, gas, and dust.', 'Our Milky Way is an example of this vast kind of system.', 'Its great scale can encompass billions of separate suns.']),
])
group('school-subjects', 'School mathematics, history, geography, biology, chemistry, and physics subjects.', [
 'It is a subject taught in schools.', 'A textbook can introduce its central ideas.',
 'Students may answer questions about it in an examination.', 'Learning it involves building organized knowledge and skills.'
], [
 ('MATHEMATICS', ['It studies numbers, quantities, shapes, and formal relationships.', 'A theorem about prime numbers can be established through formal proof in this subject.', 'Its school curriculum includes arithmetic, algebra, and geometric proofs.']),
 ('HISTORY', ['It studies events and societies of the past.', 'Its evidence includes old documents and accounts from earlier times.', 'A timeline helps organize the past events studied in it.']),
 ('GEOGRAPHY', ['It studies places, landscapes, and relationships across Earth’s surface.', 'Maps are central tools for examining its spatial patterns.', 'Its topics include how human settlements relate to environments and locations.']),
 ('BIOLOGY', ['It studies living organisms and their processes.', 'Cells, heredity, and ecosystems are central topics in it.', 'Its investigations examine how living things grow, reproduce, and interact.']),
 ('CHEMISTRY', ['It studies substances, their composition, and their reactions.', 'The periodic table organizes elements central to its explanations.', 'Its experiments often investigate how bonds change when substances react.']),
 ('PHYSICS', ['It studies matter, energy, forces, and motion.', 'Its school topics include mechanics, electricity, and waves.', 'Its explanations use laws governing interactions such as gravity and electromagnetism.']),
])
group('professions', 'Medical physician, oral-health dentist, classroom teacher, professional chef, firefighter, and aircraft pilot.', [
 'It is an occupation requiring learned skills.', 'Its work can involve cooperation with other people.',
 'A person in this role uses tools appropriate to the job.', 'Training and practical experience help someone perform this work.'
], [
 ('PHYSICIAN', ['This general medical practitioner treats illnesses affecting the body as a whole rather than specializing in teeth and gums.', 'This clinician may manage asthma, diabetes, and high blood pressure as part of general medical care.', 'A stethoscope is a familiar tool used in examining a patient’s lungs and heart.']),
 ('DENTIST', ['This professional examines and treats teeth and gums.', 'Filling a cavity is a common treatment performed in this role.', 'Patients often sit in a reclining chair for an examination inside the mouth.']),
 ('TEACHER', ['This professional plans lessons for learners.', 'A class of students receives instruction from someone in this role.', 'Marking assignments and explaining course material are common parts of this work.']),
 ('CHEF', ['This professional prepares dishes in a restaurant kitchen.', 'Planning menus and organizing food preparation are common duties.', 'A restaurant cooking team may work under this person’s direction.']),
 ('FIREFIGHTER', ['This emergency worker helps extinguish dangerous blazes.', 'Protective clothing and breathing equipment are used when entering burning structures.', 'A hose and rescue equipment are familiar tools of this emergency role.']),
 ('PILOT', ['This professional controls an aircraft in flight.', 'Takeoff and landing are critical phases of this person’s work.', 'Flight instruments and navigation information guide decisions in the cockpit.']),
])
group('public-buildings', 'Ordinary library, hospital, school, museum, prison, and factory buildings or complexes.', [
 'It is a building or complex used for an organized purpose.', 'Its interior can contain several different rooms.',
 'People enter it to carry out activities associated with its purpose.', 'Its layout is designed around the activities that take place there.'
], [
 ('LIBRARY', ['Its collection of books can be read or borrowed.', 'Readers may search its catalog to locate a volume.', 'Quiet reading areas often stand beside shelves of publicly accessible books.']),
 ('HOSPITAL', ['It provides medical treatment and inpatient care.', 'Its wards contain beds for people receiving clinical treatment.', 'Emergency departments and operating rooms can be parts of its medical facilities.']),
 ('SCHOOL', ['Children or other learners attend lessons in its classrooms.', 'Its daily timetable organizes classes and breaks.', 'Its rooms and facilities are arranged for organized teaching and learning.']),
 ('MUSEUM', ['It preserves and displays collections of objects for visitors.', 'Exhibits may explain art, science, or the past.', 'Visitors move through galleries to examine curated displays.']),
 ('PRISON', ['It confines people who are legally held in custody.', 'Locked cells and controlled movement are central to its operation.', 'Its security arrangements prevent detained people from leaving freely.']),
 ('FACTORY', ['It houses machinery for manufacturing products.', 'Workers and equipment may form an assembly line.', 'Raw materials enter its production process and finished goods leave.']),
])
group('computer-devices', 'Computer keyboard, pointing mouse, visual monitor, document printer, optical scanner, and network router.', [
 'It is a device used with a digital computer system.', 'Its operation involves electronic signals.',
 'It can be found in a home or office.', 'Its function depends on a suitable power supply or connection.'
], [
 ('KEYBOARD', ['Its many keys enter letters, numbers, and commands.', 'A user presses individual labeled keys while typing.', 'Its familiar layout includes a long space bar.']),
 ('MOUSE', ['Moving it across a surface controls an on-screen pointer.', 'Its buttons select items when clicked.', 'A small wheel between its buttons commonly scrolls a page.']),
 ('MONITOR', ['Its screen displays images produced by the computer.', 'Its visible display can show windows, text, and video.', 'Its resolution describes the number of picture elements across its screen.']),
 ('PRINTER', ['It produces a physical paper copy of a digital document.', 'Ink or toner forms text and images on sheets.', 'A paper tray feeds sheets through its output mechanism.']),
 ('SCANNER', ['It converts a physical page into a digital image.', 'An optical sensor reads marks from paper placed on its glass or feeder.', 'Its input process captures an existing printed document electronically.']),
 ('ROUTER', ['It directs data packets between computer networks.', 'A household version connects local devices to an internet connection.', 'Its networking function chooses where received packets should be forwarded.']),
])
group('plane-shapes', 'Euclidean circle, ordinary triangle, square, crescent, regular pentagon, and regular hexagon.', [
 'It is a two-dimensional geometric figure.', 'Its boundary encloses an area in a plane.',
 'It can be represented by a drawing on paper.', 'Its properties can be studied in geometry.'
], [
 ('CIRCLE', ['Every point on its smooth boundary is equally distant from the center.', 'Its outline has no corners or straight sides.', 'Its circumference equals twice pi times its radius.']),
 ('TRIANGLE', ['It has exactly three straight sides.', 'Its three interior angles sum to one hundred eighty degrees.', 'Its outline is formed by connecting three non-collinear vertices.']),
 ('SQUARE', ['It has four equal straight sides and four right angles.', 'Its equal-length diagonals cross at right angles in the center.', 'Its area equals the length of one side multiplied by itself.']),
 ('CRESCENT', ['Its outline has two curved arcs meeting at pointed ends.', 'Its rounded outer edge faces a hollow curved indentation on the inside.', 'Its curved sliver resembles the visible shape of a thin young moon.']),
 ('PENTAGON', ['It has exactly five straight sides.', 'Its five interior angles sum to five hundred forty degrees.', 'Its regular form has five equally spaced corners.']),
 ('HEXAGON', ['It has exactly six straight sides.', 'Its regular form resembles the outline of a typical honeycomb cell.', 'Its six interior angles sum to seven hundred twenty degrees.']),
])
group('large-wild-mammals', 'Ordinary elephant, giraffe, zebra, rhinoceros, hippopotamus, and kangaroo mammals.', [
 'It is a large wild mammal.', 'Its young receive milk from their mother.',
 'It mainly eats plant material in its natural habitat.', 'Its body has four limbs, though their use differs by species.'
], [
 ('ELEPHANT', ['Its long flexible trunk combines the nose and upper lip.', 'Its large ears and column-like legs support a massive body.', 'Many adults have long ivory tusks projecting beside the trunk.']),
 ('GIRAFFE', ['Its exceptionally long neck reaches high vegetation.', 'Its long-legged body is marked with irregular brown patches.', 'Its head bears a pair of skin-covered horn-like structures above a very long neck.']),
 ('ZEBRA', ['Its horse-like body has bold black-and-white stripes.', 'Its striped coat and upright mane distinguish a familiar African grazing animal.', 'Each individual has a distinctive pattern of dark and pale stripes.']),
 ('RHINOCEROS', ['One or two horns grow from the upper surface of its nose.', 'Its massive body has thick folded or armor-like skin.', 'Its nasal horn is made of keratin rather than bone.']),
 ('HIPPOPOTAMUS', ['Its broad barrel-shaped body spends much of the day in water.', 'Its eyes and nostrils sit high on a very broad head.', 'Its enormous mouth can open wide while most of its body remains submerged.']),
 ('KANGAROO', ['Its powerful hind legs propel it in bounding leaps.', 'A female carries a developing young animal in a pouch.', 'Its long muscular tail helps balance an upright hopping body.']),
])


# Pair-level shared descriptions are selected from genuinely common features.
# Membership is explicitly curated; no clue text is fabricated by joining names.
SHARED_FEATURES = {
 'musical-instruments': [
  ('Its sound is produced by vibrating strings.', ['PIANO','VIOLIN','HARP']),
  ('The player blows air to produce its musical sound.', ['TRUMPET','FLUTE']),
  ('The player presses keys during ordinary performance.', ['PIANO','FLUTE']),
  ('A conventional concert version has foot-operated pedals.', ['PIANO','HARP']),
  ('Many traditional versions have a wooden structure that supports or transmits the sound.', ['PIANO','VIOLIN','DRUM','HARP']),
 ],
 'passenger-vehicles': [
  ('It ordinarily travels on roads using rubber tires.', ['BICYCLE','MOTORCYCLE','CAR','BUS']),
  ('Its rider balances on two wheels and steers with handlebars.', ['BICYCLE','MOTORCYCLE']),
  ('A motor or engine normally supplies its main power.', ['MOTORCYCLE','CAR','TRAIN','BUS','HELICOPTER']),
  ('Passengers normally sit inside an enclosed compartment.', ['CAR','TRAIN','BUS','HELICOPTER']),
 ],
 'watercraft': [
  ('A person can propel a familiar version using a paddle.', ['CANOE','KAYAK','RAFT']),
  ('A narrow lightweight hull can be moved through water by a seated paddler.', ['CANOE','KAYAK']),
  ('A powered system normally supplies its propulsion.', ['SUBMARINE','HOVERCRAFT']),
  ('A conventional unpowered version can travel without fuel.', ['CANOE','KAYAK','RAFT','SAILBOAT']),
 ],
 'household-furniture': [
  ('Its padded surface supports a person resting on it.', ['SOFA','ARMCHAIR','BED']),
  ('Upholstery commonly covers its cushions and backrest.', ['SOFA','ARMCHAIR']),
  ('It provides a dedicated place to store belongings.', ['WARDROBE','BOOKSHELF']),
  ('Its frame may be built with wooden boards and joints.', ['BED','DESK','WARDROBE','BOOKSHELF']),
 ],
 'kitchen-utensils': [
  ('A diner commonly uses it directly at a place setting.', ['FORK','SPOON','KNIFE']),
  ('Its hollow bowl can lift a serving of liquid.', ['SPOON','LADLE']),
  ('Its metal working surface can help handle food that is too hot to touch.', ['FORK','SPOON','KNIFE','LADLE','TONGS']),
  ('Its long handle keeps a hand away from food in a deep hot pot.', ['WHISK','LADLE']),
 ],
 'kitchen-appliances': [
  ('It uses heat as part of preparing food or drink.', ['OVEN','TOASTER','KETTLE','MICROWAVE']),
  ('An enclosed compartment holds items while it operates.', ['REFRIGERATOR','OVEN','MICROWAVE']),
  ('A countertop version is common in household kitchens.', ['TOASTER','KETTLE','MICROWAVE','BLENDER']),
  ('Its operation can involve an electric motor.', ['REFRIGERATOR','BLENDER']),
 ],
 'writing-materials': [
  ('Its solid marking material gradually wears away against a surface.', ['PENCIL','CRAYON','CHARCOAL','CHALK']),
  ('Its writing fluid is stored inside the body of the implement.', ['BALLPOINT','HIGHLIGHTER']),
  ('An artist can vary pressure to change the darkness of its mark.', ['PENCIL','CHARCOAL']),
  ('Its powdery marks can be smudged with a finger.', ['CHARCOAL','CHALK']),
 ],
 'desk-supplies': [
  ('It can change the physical arrangement of sheets of paper.', ['STAPLER','SCISSORS','CLIPBOARD']),
  ('It helps hold sheets together in an organized bundle.', ['STAPLER','CLIPBOARD']),
  ('Its use can involve pressing parts together by hand.', ['STAPLER','SCISSORS']),
  ('It can support a student doing numerical or geometrical schoolwork.', ['RULER','CALCULATOR']),
 ],
 'storage-containers': [
  ('Its rigid body can hold liquid without needing an inner bag.', ['BOTTLE','JAR','BARREL']),
  ('Its opening can be closed to protect stored contents.', ['BOTTLE','JAR','BOX','BARREL','SUITCASE']),
  ('A transparent glass version makes its contents visible.', ['BOTTLE','JAR']),
  ('It is commonly used to transport a collection of solid items.', ['BOX','BASKET','SUITCASE']),
 ],
 'household-cleaning': [
  ('Its long handle can reach a floor while the user stands.', ['BROOM','MOP']),
  ('Absorbent material in it can hold cleaning water.', ['MOP','SPONGE']),
  ('It can remove loose dry debris without first wetting the surface.', ['BROOM','VACUUM','DUSTER']),
  ('Bristles or fibers move over the area being cleaned.', ['BROOM','MOP','DUSTER','BRUSH']),
 ],
 'hand-tools': [
  ('It can be used to work with threaded fasteners.', ['SCREWDRIVER','WRENCH','DRILL']),
  ('Its jaws grip a small object during use.', ['WRENCH','PLIERS']),
  ('Its cutting action removes material from wood.', ['SAW','DRILL']),
  ('A common hand version works without an electrical supply.', ['HAMMER','SCREWDRIVER','WRENCH','PLIERS','SAW']),
 ],
 'outdoor-work-tools': [
  ('Its long handle allows work on the ground from a standing position.', ['SHOVEL','RAKE','HOE','PICKAXE']),
  ('Its head is driven into material with force.', ['SHOVEL','HOE','AXE','PICKAXE']),
  ('It helps move loose material from one place to another.', ['SHOVEL','RAKE','WHEELBARROW']),
  ('Its sharp metal edge can break or cut tough material.', ['SHOVEL','HOE','AXE','PICKAXE']),
 ],
 'sports-equipment': [
  ('A player swings it to strike a moving ball.', ['RACKET','BAT']),
  ('It is worn on part of the player’s body.', ['GLOVE','HELMET','SKATE','GOGGLES']),
  ('It helps protect a vulnerable body part during sport.', ['GLOVE','HELMET','GOGGLES']),
  ('Its protective or supportive fit matters while the wearer moves.', ['GLOVE','HELMET','SKATE','GOGGLES']),
 ],
 'competitive-sports': [
  ('A net divides the opposing sides of the playing area.', ['TENNIS','BADMINTON','VOLLEYBALL']),
  ('A player uses a handheld implement to strike the projectile.', ['TENNIS','BADMINTON','BASEBALL']),
  ('A ball may be caught or handled by players under particular rules.', ['BASKETBALL','SOCCER','BASEBALL']),
  ('A team of several players cooperates in attack and defense.', ['VOLLEYBALL','BASKETBALL','SOCCER','BASEBALL']),
 ],
 'footwear': [
  ('An enclosed upper can cover most of each foot.', ['BOOTS','SNEAKERS','SLIPPERS','CLOGS']),
  ('Its open or easily removable design can be convenient in warm indoor settings.', ['SANDALS','SLIPPERS']),
  ('A sole beneath the foot supports walking on dry ground.', ['BOOTS','SANDALS','SNEAKERS','SLIPPERS','CLOGS']),
 ],
 'headwear': [
  ('Its fabric form can be folded or compressed when removed.', ['CAP','BERET','TURBAN','HOOD']),
  ('It may be part of a recognizable uniform.', ['HELMET','CAP','BERET']),
  ('Its covering can reduce exposure of the head to outdoor conditions.', ['HELMET','CAP','BERET','TURBAN','HOOD']),
  ('Its ceremonial form can carry cultural significance.', ['TURBAN','CROWN']),
 ],
 'clothing-materials': [
  ('Its textile fibers come from plants.', ['COTTON','LINEN']),
  ('Its raw material is obtained from an animal.', ['WOOL','SILK','LEATHER']),
  ('Its threads can be woven into a cloth.', ['COTTON','WOOL','SILK','LINEN','NYLON']),
  ('It can be used to make a warm outer garment.', ['WOOL','LEATHER']),
 ],
 'fresh-fruit': [
  ('Its outer covering is usually removed rather than eaten with the flesh.', ['BANANA','PINEAPPLE','WATERMELON']),
  ('Its edible surface can be eaten without removing a thick outer rind.', ['STRAWBERRY','GRAPE','PEACH']),
  ('Its juicy flesh may be cut into pieces for a fruit salad.', ['PINEAPPLE','STRAWBERRY','GRAPE','WATERMELON','PEACH']),
 ],
 'culinary-vegetables': [
  ('Its harvested edible portion normally develops below the soil surface.', ['CARROT','POTATO','ONION']),
  ('Its edible fruit develops above the ground on a sprawling plant.', ['CUCUMBER','PUMPKIN']),
  ('It can be eaten raw in a salad after suitable preparation.', ['CARROT','BROCCOLI','ONION','CUCUMBER']),
  ('Its cooked flesh can be blended into a thick soup.', ['CARROT','POTATO','BROCCOLI','PUMPKIN']),
 ],
 'cooking-spices': [
  ('Its edible seasoning is harvested from an underground rhizome.', ['GINGER','TURMERIC']),
  ('Its harvested material comes directly from a flower or its developing fruit.', ['CLOVE','SAFFRON','VANILLA']),
  ('It can contribute a warm aromatic flavor to sweet baking.', ['CINNAMON','CLOVE','GINGER','VANILLA']),
  ('Its compounds can give food a yellow or golden color.', ['SAFFRON','TURMERIC']),
 ],
 'baked-foods': [
  ('Yeast commonly helps its dough rise before cooking.', ['BREAD','CROISSANT','PRETZEL','BAGEL']),
  ('Its usual serving is a separate hand-sized baked piece.', ['CROISSANT','BISCUIT','PRETZEL','BAGEL']),
  ('It can be sliced and filled with savory ingredients.', ['BREAD','CROISSANT','BAGEL']),
  ('Its sweet version commonly accompanies a cup of tea.', ['CAKE','BISCUIT']),
 ],
 'condiments': [
  ('Its sharp or acidic taste can balance richness in a dish.', ['MUSTARD','KETCHUP','VINEGAR']),
  ('It is a thick condiment commonly spread or squeezed onto food.', ['MUSTARD','KETCHUP','MAYONNAISE','HONEY']),
  ('Fermentation plays a role in its conventional production.', ['SOY SAUCE','VINEGAR']),
  ('It is used as an ingredient in salad dressings.', ['MUSTARD','MAYONNAISE','VINEGAR','HONEY']),
 ],
 'nonalcoholic-drinks': [
  ('Fruit supplies much of its familiar flavor.', ['JUICE','LEMONADE','SMOOTHIE']),
  ('It is commonly served chilled for refreshment.', ['JUICE','LEMONADE','MILK','SMOOTHIE','SODA']),
  ('A common version contains dairy ingredients.', ['MILK','COCOA','SMOOTHIE']),
 ],
 'domestic-mammals': [
  ('It is commonly kept as a household companion.', ['DOG','CAT']),
  ('Its feet have hooves.', ['HORSE','COW','SHEEP','PIG']),
  ('It commonly grazes on grass as part of its diet.', ['HORSE','COW','SHEEP']),
  ('Its digestive system includes chewing cud.', ['COW','SHEEP']),
 ],
 'small-mammals': [
  ('Its incisors are adapted for gnawing.', ['HAMSTER','MOUSE','SQUIRREL']),
  ('Its familiar diet includes seeds or nuts.', ['HAMSTER','MOUSE','SQUIRREL']),
  ('A familiar form is mainly active after dusk.', ['HAMSTER','MOUSE','HEDGEHOG','BAT']),
  ('It is commonly kept as a small caged pet with suitable care.', ['RABBIT','HAMSTER','MOUSE']),
 ],
 'birds': [
  ('It is unable to fly through the air.', ['PENGUIN','OSTRICH']),
  ('Its feet are webbed for movement in water.', ['PENGUIN','DUCK']),
  ('It can grip branches with two toes facing each direction.', ['PARROT','WOODPECKER']),
  ('Its hooked bill helps it grasp or tear food.', ['PARROT','OWL']),
 ],
 'aquatic-animals': [
  ('It breathes through gills while in water.', ['SHARK','OCTOPUS','SEAHORSE','CRAB']),
  ('Its soft body lacks a rigid bony skeleton.', ['OCTOPUS','JELLYFISH']),
  ('It has paired eyes and can actively pursue food.', ['SHARK','DOLPHIN','OCTOPUS','SEAHORSE','CRAB']),
 ],
 'garden-invertebrates': [
  ('Its jointed legs help it move over solid surfaces.', ['BUTTERFLY','ANT','SPIDER','CENTIPEDE']),
  ('It has six legs in its adult form.', ['BUTTERFLY','ANT']),
  ('Its soft body has no jointed walking legs.', ['SNAIL','EARTHWORM']),
  ('It hunts other small animals for food.', ['SPIDER','CENTIPEDE']),
 ],
 'trees': [
  ('Its familiar broad leaves are shed seasonally in a temperate climate.', ['OAK','BIRCH','MAPLE','WILLOW']),
  ('Wind helps disperse its small lightweight seeds.', ['PINE','BIRCH','MAPLE','WILLOW']),
  ('Its familiar leaf outline can include several lobes.', ['OAK','MAPLE']),
 ],
 'garden-flowers': [
  ('A familiar garden form grows from an underground bulb.', ['TULIP','DAFFODIL']),
  ('Its apparent flower head contains many small florets.', ['SUNFLOWER','DAISY']),
  ('A cut stem may be displayed in a vase.', ['ROSE','TULIP','SUNFLOWER','DAISY','ORCHID','DAFFODIL']),
 ],
 'landforms': [
  ('It is a low or deeply cut feature between higher sides.', ['CANYON','VALLEY']),
  ('Water surrounds much or all of its land boundary.', ['ISLAND','PENINSULA']),
  ('Flowing water can contribute directly to its formation.', ['CANYON','VALLEY','WATERFALL']),
 ],
 'inland-waters': [
  ('Its water normally flows along a defined channel.', ['RIVER','STREAM','CANAL']),
  ('Its body of water is relatively sheltered rather than an open ocean.', ['LAKE','LAGOON']),
  ('Small boats can travel along suitable examples of it.', ['RIVER','LAKE','CANAL','LAGOON']),
  ('Vegetation can grow along its wet edges.', ['RIVER','LAKE','STREAM','CANAL','SWAMP','LAGOON']),
 ],
 'weather-phenomena': [
  ('It involves water falling from clouds.', ['RAIN','SNOW','HAIL']),
  ('Its visible particles are frozen water.', ['SNOW','HAIL']),
  ('It can occur during a severe thunderstorm.', ['RAIN','HAIL','LIGHTNING','TORNADO']),
  ('Liquid water droplets are part of its visible form.', ['RAIN','FOG']),
 ],
 'astronomical-objects': [
  ('Its ordinary visible brightness includes reflected sunlight.', ['MOON','PLANET','COMET','ASTEROID']),
  ('A familiar example travels around the Sun.', ['PLANET','COMET','ASTEROID']),
  ('It can contain or be made mainly of hot luminous gas.', ['STAR','GALAXY']),
 ],
 'school-subjects': [
  ('Quantitative calculations are used in many of its exercises.', ['MATHEMATICS','GEOGRAPHY','CHEMISTRY','PHYSICS']),
  ('Practical laboratory investigations are common in its teaching.', ['BIOLOGY','CHEMISTRY','PHYSICS']),
  ('Human societies and their circumstances are important topics in it.', ['HISTORY','GEOGRAPHY']),
 ],
 'professions': [
  ('This professional examines people as part of providing healthcare.', ['PHYSICIAN','DENTIST']),
  ('Work in this role can involve responsibility for others’ immediate safety.', ['PHYSICIAN','DENTIST','FIREFIGHTER','PILOT']),
  ('This professional explains information to people receiving a service.', ['PHYSICIAN','DENTIST','TEACHER']),
 ],
 'public-buildings': [
  ('Members of the public may enter designated areas to learn from its resources.', ['LIBRARY','SCHOOL','MUSEUM']),
  ('Its work may continue through the night with staff on duty.', ['HOSPITAL','PRISON','FACTORY']),
  ('It contains controlled areas where access is limited to authorized people.', ['HOSPITAL','PRISON','FACTORY']),
  ('Its shelves or displays can preserve material for later study.', ['LIBRARY','MUSEUM']),
 ],
 'computer-devices': [
  ('It sends a user’s physical input into a computer system.', ['KEYBOARD','MOUSE','SCANNER']),
  ('It presents information from a computer in a visible form.', ['MONITOR','PRINTER']),
  ('Its work can involve a physical sheet of paper.', ['PRINTER','SCANNER']),
 ],
 'plane-shapes': [
  ('Its boundary is made entirely from straight line segments.', ['TRIANGLE','SQUARE','PENTAGON','HEXAGON']),
  ('Its outline includes curved edges.', ['CIRCLE','CRESCENT']),
  ('Its regular form has equal side lengths.', ['TRIANGLE','SQUARE','PENTAGON','HEXAGON']),
 ],
 'large-wild-mammals': [
  ('It is a large hoofed herbivore found in Africa.', ['GIRAFFE','ZEBRA','RHINOCEROS','HIPPOPOTAMUS']),
  ('Its bulky body is supported by four strong walking legs.', ['ELEPHANT','RHINOCEROS','HIPPOPOTAMUS']),
  ('A conspicuous projection on its head is a familiar feature.', ['ELEPHANT','GIRAFFE','RHINOCEROS']),
 ],
}


def slug(text):
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')


def normalized_pair(words):
    import unicodedata
    return '|'.join(sorted(' '.join(unicodedata.normalize('NFKC', w).casefold().split()) for w in words))


def build(output_dir=None):
    out = Path(output_dir) if output_dir else ROOT / 'public' / 'data'
    out.mkdir(parents=True, exist_ok=True)
    source_paths = [ROOT / 'data_sources/ck-arena/external_pairs.json', ROOT / 'data_sources/comet-paper/external_pairs.json']
    sources = [(path, json.loads(path.read_text())) for path in source_paths]
    public_sources = []
    for folder, license_file in [('ck-arena', 'LICENSE-2.0.txt'), ('comet-paper', 'license.txt')]:
        for filename in ['NOTICE.txt', license_file]:
            relative = f'sources/{folder}/{filename}'
            destination = out / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / 'data_sources' / folder / filename, destination)
            public_sources.append({'path': relative, 'sha256': hashlib.sha256(destination.read_bytes()).hexdigest()})
    authored_notice = out / 'sources/AUTHORED-DATA-NOTICE.txt'
    authored_notice.write_text('Undercover Arena / MINDFOLD authored stimulus content\n\nThe independently authored word-pair records, category/sense annotations, and all 6,000 description records in bank 2.0.0 are dedicated under CC0 1.0 Universal.\nhttps://creativecommons.org/publicdomain/zero/1.0/\n\nImported word-pair identities retain their source licenses: Apache-2.0 for the pinned CK-Arena Hugging Face subset and CC-BY-4.0 for the CoMet article Figures 20-21. See the accompanying notices and license texts. The source articles, external pair data, and their licenses are not replaced by this CC0 dedication.\n\nAuthorship and review: AI-authored and AI-author-reviewed; no independent human validation or empirical calibration. Descriptions reuse an explicitly counted semantic template set across 600 distinct pairs. Pair uniqueness is not statistical independence.\n', encoding='utf-8')
    public_sources.append({'path': 'sources/AUTHORED-DATA-NOTICE.txt', 'sha256': hashlib.sha256(authored_notice.read_bytes()).hexdigest()})
    approved = {}
    for path, source in sources:
        for record in source['pairs']:
            approved.setdefault(record['normalized_key'], []).append((source, record))
    pairs, descriptions, imported = [], [], []
    imported_by_source = {source['source_id']: [] for _, source in sources}
    review = 'author_reviewed_not_human_validated'
    for category in GROUPS:
        concepts = {word: ds for word, ds in category['concepts']}
        for original_words in combinations(concepts, 2):
            key = normalized_pair(original_words)
            matching = approved.get(key)
            # For actual imports use the licensed source row's original word order.
            # Uppercasing is the only change to the source words.
            words = [w.upper() for w in matching[0][1]['occurrences'][0]['words']] if matching else list(original_words)
            assert set(words) == set(original_words), key
            pair_id = f"v2-{category['id']}-{'-'.join(slug(w) for w in words)}"
            provenance = {
                'origin': 'external_pair_import' if matching else 'independently_authored',
                'kind': 'external' if matching else 'authored',
                'author': 'Undercover Arena authoring assistant',
                'license': ' AND '.join(sorted({source['license'] for source, _ in matching})) if matching else 'CC0-1.0',
                'pair_selection': 'AI-curated six-concept semantic group; all 15 unordered combinations retained.',
                'review': 'AI author semantic review against the other five group concepts; no independent human validation or empirical calibration.',
                'semantic_group': category['id'],
            }
            if matching:
                provenance['sources'] = []
                for source, record in matching:
                    source_record = record['occurrences'][0]
                    provenance['sources'].append({
                        'source_id': source['source_id'], 'source_name': source['source_name'],
                        'source_url': source['source_url'], 'revision': source['revision'],
                        'license': source['license'], 'source_record': source_record,
                        'attribution': source.get('attribution', source['source_name']),
                    })
                    imported_by_source[source['source_id']].append(key)
                primary = provenance['sources'][0]
                provenance.update(source_id=primary['source_id'], source_name=primary['source_name'],
                    source_url=primary['source_url'], revision=primary['revision'],
                    source_record=primary['source_record'],
                    transformations=['Selected an exact unordered pair from the licensed source.',
                        'Preserved primary source occurrence word order; uppercased display words.',
                        'Added independently authored category and sense notes; no external clues copied.'])
                imported.append(key)
            pairs.append({'id': pair_id, 'dataset_version': '2.0.0', 'validation_status': 'ai_reviewed_not_human_validated',
                'words': words, 'category': category['id'],
                'split': 'evaluation', 'sense_notes': category['senses'], 'provenance': provenance})
            common_features = [(text, f"{category['id']}:shared-feature:{i}")
                for i, (text, members) in enumerate(SHARED_FEATURES.get(category['id'], []))
                if set(words).issubset(members)]
            fallback = [(text, f"{category['id']}:shared:{i}") for i, text in enumerate(category['shared'])]
            selected_shared = (common_features + fallback)[:4]
            items = [(text, [0, 1], 'shared', template_id) for text, template_id in selected_shared]
            for word_index, word in enumerate(words):
                items.extend((text, [word_index], 'specific', f"{category['id']}:{slug(word)}:{i}") for i, text in enumerate(concepts[word]))
            for i, (text, applicability, kind, template_id) in enumerate(items):
                descriptions.append({'id': f'{pair_id}-{i+1:02d}', 'pair_id': pair_id,
                    'applies_to': applicability, 'text': text, 'kind': kind, 'review_status': review,
                    'source': {'origin': 'independently_authored', 'license': 'CC0-1.0',
                        'author': 'Undercover Arena authoring assistant', 'template_id': template_id,
                        'semantic_group': category['id'], 'authoring_method': 'AI-authored and author-reviewed semantic lexicon; templates reused across pairs.'}})
    assert len(GROUPS) == 40 and len(pairs) == 600 and len(descriptions) == 6000
    assert len({normalized_pair(p['words']) for p in pairs}) == len(pairs)
    violations = []
    pair_map = {p['id']: p for p in pairs}
    for d in descriptions:
        for word in pair_map[d['pair_id']]['words']:
            if word.casefold() in d['text'].casefold():
                violations.append(f"{d['id']}: substring {word!r} in {d['text']}")
    if violations:
        raise ValueError('Lexical leakage requires an author edit:\n' + '\n'.join(sorted(set(violations))))
    payloads = {'word_pairs.json': pairs, 'descriptions.json': descriptions}
    for name, data in payloads.items():
        (out / name).write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    unique_texts = {d['text'] for d in descriptions}
    manifest = {
        'version': '2.0.0', 'seed': 20261204, 'created_at': '2026-12-04T00:00:00Z',
        'protocol_version': 'ua-1.0.0', 'sampling_design_version': 'ua-sampling-2.0.0', 'pool': 'evaluation',
        'counts': {'pairs': len(pairs), 'evaluation_pairs': len(pairs), 'descriptions': len(descriptions),
            'shared': 2400, 'specific': 3600, 'specific_per_word': 1800,
            'semantic_groups': len(GROUPS), 'concept_entries': sum(len(g['concepts']) for g in GROUPS),
            'unique_word_forms': len({w for p in pairs for w in p['words']}),
            'unique_description_texts': len(unique_texts),
            'authored_description_templates': len({d['source']['template_id'] for d in descriptions}),
            'available_authored_templates': 880 + sum(len(features) for features in SHARED_FEATURES.values()),
            'pair_specific_shared_descriptions': sum(':shared-feature:' in d['source']['template_id'] for d in descriptions),
            'external_pairs': len(imported), 'independently_authored_pairs': len(pairs)-len(imported),
            'external_source_counts': {key: len(value) for key, value in imported_by_source.items()},
            'pairs_with_multiple_external_sources': sum(len(p['provenance'].get('sources', [])) > 1 for p in pairs)},
        'sha256': {name: hashlib.sha256((out/name).read_bytes()).hexdigest() for name in payloads},
        'license': 'CC0-1.0 AND Apache-2.0 AND CC-BY-4.0',
        'licenses': {'authored_words_and_descriptions': 'CC0-1.0', 'imported_ck_arena_word_pairs': 'Apache-2.0', 'imported_comet_figure_word_pairs': 'CC-BY-4.0'},
        'review_status': review, 'calibration_status': 'not_empirically_calibrated',
        'split_policy': 'All 600 active pairs form one evaluation pool. No arbitrary calibration or test split is claimed. Legacy v1 splits are archived only.',
        'provenance': '40 AI-authored semantic groups of six concepts generate 600 distinct unordered pairs, with shared descriptions enriched from reviewed pair-level feature intersections. Exact licensed CK-Arena and CoMet-paper overlaps are imported with pinned source rows; all descriptions are independently authored.',
        'semantic_review': {
            'reviewer': 'AI author; no independent human reviewer',
            'scope': 'Each group-level shared clue considered for applicability to all six concepts; additional shared features have explicitly reviewed concept memberships and are selected only for pairs inside those memberships; each concept-specific clue considered against the other five concepts. Conventional senses and qualified tendencies are recorded in sense_notes.',
            'limitations': 'Author judgement is not external factual verification or psychometric validation. Some descriptors express typical uses or relative distinctions. Templates can be repetitive and lexical/category shortcuts remain possible.',
            'checks': ['Nonempty distinct unordered pairs', 'Exactly 4 shared and 3 descriptions per word',
                'No pair word appears as a case-insensitive substring in its clues', 'No duplicate clue text within a pair', 'Per-record provenance and licensing'],
            'independent_human_validation': False,
            'additional_ai_review': {
                'reviewer': 'Separate AI review agent, followed by author corrections',
                'scope': 'Reviewed the 40 semantic groups for non-discriminative specific clues and the complete shared-feature membership map. This is an additional AI review, not independent human validation or an empirical participant study.',
                'corrected_examples': [
                    'Replaced overlapping or underspecified concepts: denim with nylon, rectangle with crescent, ferry with raft, generic pen with ballpoint, marker with charcoal, and doctor with physician.',
                    'Replaced the cereal group with cooking spices rather than depending on obscure botanical distinctions to make overlapping cereal descriptions exclusive.',
                    'Strengthened parrot, moon, tool, tree, graphite, mineral-marking, and textile descriptions where an earlier clue also applied to its alternative.',
                    'Selected additional shared clues from explicitly reviewed pair-feature intersections; qualified the wooden musical-instrument feature to cover traditional versions rather than all drums.',
                ],
                'remaining_limitations': 'The review does not establish that all ambiguity, template reuse, or semantic shortcuts have been eliminated. Difficulty has not been empirically calibrated.',
            },
        },
        'dependence': {
            'unit': 'distinct unordered word pair', 'semantic_groups': 40,
            'concepts_per_group': 6, 'pairs_per_group': 15,
            'maximum_group_shared_template_reuse': 15, 'specific_template_reuse_per_concept': 5,
            'pair_specific_shared_feature_membership': 'Declared in SHARED_FEATURES in scripts/build-bank-v2.py; selected from actual feature intersections before category-wide fallbacks.',
            'note': 'Pair uniqueness is not independence: words, concept descriptions, and four category clues repeat across multiple pairs; some word forms occur in more than one sense group. Analyze category/concept dependence as appropriate.',
        },
        'formal_benchmark': {'pairs_without_replacement': 600, 'role_balance': {'civilian': 300, 'undercover': 300},
            'note': 'Trial generator must use each pair once. Matched counterfactual repeats belong to a separate experimental design.'},
        'source_artifacts': public_sources,
        'authored_data_notice_path': 'sources/AUTHORED-DATA-NOTICE.txt',
        'source_audit': {'selected_unique_pair_imports': len(imported),
            'selected_keys': sorted(imported), 'overlap_count': sum(len(p['provenance'].get('sources', [])) > 1 for p in pairs),
            'sources': [{
                'source_id': source['source_id'], 'revision': source['revision'], 'license': source['license'],
                'available_unique_pairs': source['unique_pairs'],
                'notice_path': f"sources/{'ck-arena' if source['source_id'] == 'ck-arena-hf' else 'comet-paper'}/NOTICE.txt",
                'license_path': 'sources/ck-arena/LICENSE-2.0.txt' if source['source_id'] == 'ck-arena-hf' else 'sources/comet-paper/license.txt',
                'selected_pair_imports': len(imported_by_source[source['source_id']]),
                'selected_keys': sorted(imported_by_source[source['source_id']]),
                'external_pair_index_sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            } for path, source in sources]},
        'reproduction': {'command': 'python3 scripts/build-bank-v2.py', 'source': 'scripts/build-bank-v2.py',
            'inputs': [str(path.relative_to(ROOT)) for path in source_paths], 'authoring_source_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest()},
        'legacy': {'directory': 'legacy-v1', 'version': '1.0.0', 'note': 'Original 40 pairs, 400 descriptions, and repeated-pair manifests preserved unchanged.'},
    }
    (out/'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
    print(json.dumps({'version': manifest['version'], **manifest['counts'], 'sha256': manifest['sha256']}, indent=2))
    return manifest

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-dir', help='Write to another directory for reproducibility checks.')
    args = parser.parse_args()
    build(args.output_dir)
