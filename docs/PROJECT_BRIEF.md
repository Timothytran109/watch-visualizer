# PROJECT: LUXURY 3D WATCH CONFIGURATOR

Build a premium, photorealistic, interactive 3D mechanical
watch configurator from scratch.

The long-term vision is PCPartPicker for custom watch
modding combined with a luxury watch manufacturer's
interactive product configurator.

I want a genuinely impressive application that I can use
to design real custom watches before purchasing parts.

Treat this as a serious software engineering, computer
graphics, industrial design, and product design challenge.

# 1. TIME MANAGEMENT AND AUTONOMY

My current weekly usage allowance resets at 2:52 PM
Pacific Time on December 22, 2026.

Your target completion time is 2:47 PM Pacific Time today.

Check the actual current time using the system clock,
converted to America/Los_Angeles, before beginning and
periodically throughout development.

Calculate how much time remains and dynamically allocate
your work accordingly.

Suggested allocation of remaining time:

- 5% architecture and initial setup
- 35% watch geometry and rendering
- 20% customization and interface
- 25% visual inspection and refinement
- 10% testing and optimization
- 5% documentation and final delivery

Adapt these percentages as necessary.

IMPORTANT:

- Start implementing immediately after a brief plan.
- Get a working application running early.
- Save progress incrementally.
- Keep the project in a recoverable state.
- Do not stop after producing a basic working prototype
  if meaningful improvements remain and time permits.
- Do not stop simply because the initial requirements
  have been implemented.
- Use remaining time for meaningful visual refinement,
  testing, optimization, and additional functionality.
- Do not intentionally waste time, sleep until the
  deadline, or consume tokens unnecessarily.
- Reserve sufficient time for final verification.
- Aim to finish by 2:47 PM Pacific.
- If the deadline has already passed when you begin,
  report that immediately.

Work autonomously without requiring my supervision.

Do not ask me routine implementation questions.
Make reasonable engineering and design decisions yourself.

Do not return only a plan, explanation, or code snippets.
Actually create the application, run it, inspect it,
improve it, and verify it.

# 2. MULTI-AGENT EXECUTION

Use parallel subagents where supported and beneficial.

Act as the lead engineer and coordinate independent
workstreams.

Suggested responsibilities:

Agent 1: Mechanical watch geometry
- Case, lugs, crown, bezel, crystal, caseback
- Accurate dimensions and proportions
- Mechanical construction

Agent 2: Materials and rendering
- Physically based materials
- Custom shaders
- Lighting and reflections
- Photorealistic rendering

Agent 3: Dial and bracelet
- Dial construction
- Applied indices
- Watch hands
- Date complication
- Bracelet links and articulation

Agent 4: Interface and application functionality
- Configurator
- State management
- Camera controls
- Saved configurations
- Responsive layout

Agent 5: Visual quality assurance
- Browser testing
- Screenshot inspection
- Visual comparison
- Performance and functionality testing

Adjust the number of agents to available resources.

Establish shared dimensions, coordinate systems,
component interfaces, and configuration schemas before
parallel implementation.

Assign clear file ownership to prevent conflicting edits.

Integrate and review all contributions yourself.

Do not assume a subagent's implementation is correct
without verification.

# 3. RESEARCH AND REFERENCES

When web access is available, briefly research:

- Real mechanical watch construction
- NH35 and NH36 movement-based watch modding
- 36mm and 40mm watch proportions
- Luxury watch product photography
- Professional luxury watch configurators
- Physically based metal rendering
- Realistic sapphire crystal rendering
- Procedural watch bracelet construction
- Sunburst dial material techniques

Use high-quality references to guide implementation.

Study the visual presentation quality of Rolex,
Grand Seiko, Cartier, Omega, and professional automotive
configurators.

Create an original brand and interface.

Do not directly copy proprietary branding or assets.

Use appropriately licensed assets wherever necessary
and document their sources.

Do not let research consume excessive implementation time.

# 4. TECHNOLOGY STACK

Preferred technologies:

- React
- TypeScript
- Vite
- Three.js
- React Three Fiber
- Drei
- Physically based rendering
- GLSL custom shaders where beneficial
- Zustand if useful
- IndexedDB or localStorage
- Playwright for browser testing

You may change the stack if doing so materially improves
the final application.

Requirements:

- Locally runnable
- No required paid APIs
- No required accounts
- No required external backend
- No unnecessary cloud dependencies
- Maintainable component architecture
- Reproducible installation
- Clean production build

Install necessary project dependencies as appropriate.

Prefer locally stored assets so the application remains
functional without internet access after installation.

# 5. VISUAL DESIGN DIRECTION

Create a premium luxury watch design studio.

The application should feel like professional industrial
design software combined with luxury product photography.

The watch itself is the centerpiece.

Design direction:

- Large central 3D viewport
- Restrained luxury typography
- Elegant neutral color palette
- Warm whites, charcoal, graphite, and subtle gold accents
- Carefully considered spacing
- Subtle animations
- Beautiful material selection swatches
- Minimal visual clutter
- Clean configuration panels
- Smooth camera transitions
- Thoughtful interactive feedback
- Professional desktop and mobile layouts

Consider an interface with:

- Minimal top navigation
- Large central watch viewport
- Collapsible customization sidebar
- Bottom camera and environment controls
- Expandable configuration summary
- Fullscreen presentation mode

Avoid:

- Generic SaaS dashboards
- Excessive cards
- Purple gradients
- Unnecessary glassmorphism
- Oversized marketing headings
- Emoji icons
- Fake functionality
- Placeholder buttons
- Excessive rounded rectangles
- Generic AI-generated website aesthetics
- Unnecessary landing pages
- Excessive text competing with the watch

Open directly into the functional configurator.

# 6. PRIORITY ONE: PHOTOREALISTIC WATCH GEOMETRY

This is the most important requirement.

Build a genuine three-dimensional mechanical wristwatch.

Do not substitute a flat image, SVG, or layered 2D
illustration for the 3D watch.

Use detailed geometry, physically plausible proportions,
and realistic materials.

## Case

- Realistically proportioned watch case
- Sculpted and tapered lugs
- Curved case profile
- Polished chamfered edges
- Brushed metal surfaces
- Recessed transitions
- Realistic lug spacing
- Integrated crown tube
- Detailed winding crown
- Knurled crown edges
- Detailed caseback
- Appropriate mechanical tolerances

## Bezel

- Machined fluted bezel
- Individual geometric flutes
- Correctly angled reflective facets
- Smooth polished bezel alternative
- Realistic transitions between bezel and case
- Optional rotating dive bezel

## Crystal

- Actual three-dimensional sapphire crystal geometry
- Appropriate crystal thickness
- Flat sapphire option
- Double-domed sapphire option
- Realistic edge reflections
- Subtle refraction
- Optional date magnifier
- Clear dial visibility

## Dial

- Recessed dial construction
- Chapter ring
- Rehaut
- Minute track
- Accurate radial marker placement
- Applied three-dimensional indices
- Metallic index surrounds
- Recessed luminous material
- Original restrained typography
- Detailed date window
- Date wheel with readable numbers
- Realistic dial depth
- Sunburst texture
- Matte texture

## Hands

- Separate hour, minute, and second hand geometry
- Correct hand lengths
- Realistic vertical spacing
- Polished beveled edges
- Recessed luminous inserts
- Central hand stack
- Detailed central pinion
- Smooth mechanical sweeping motion
- Correct mechanical relationship between all hands

## Bracelet

- Individual three-dimensional bracelet links
- Articulated bracelet geometry
- Realistic curvature around an imaginary wrist
- Separate center and outer links
- Polished and brushed surfaces
- Properly fitted end links
- Visible link separation
- Realistic taper
- Detailed clasp
- Appropriate link thickness

A Jubilee bracelet must visibly contain its characteristic
five-link construction.

An Oyster-style bracelet must visibly contain its
three-link construction.

Avoid representing bracelets as simple solid bands.

## Mechanical accuracy

Use millimeters as the conceptual unit of measurement.

Create a shared parametric dimension system.

Changing the case size should update dependent geometry
where appropriate.

The watch must look physically convincing from the
front, back, side, and oblique viewing angles.

Pay particular attention to the small mechanical details
that distinguish a realistic watch from a basic 3D model.

# 7. PRIORITY TWO: MATERIALS AND LIGHTING

Implement convincing physically based materials.

## Metals

- Polished stainless steel
- Directionally brushed stainless steel
- Yellow gold
- Rose gold
- Two-tone metals
- Polished metal bevels
- Realistic metallic roughness
- Directional anisotropic reflections where supported
- Subtle surface imperfections where appropriate

Avoid uniformly gray metal and plastic-looking surfaces.

## Dial materials

- Radial sunburst brushing
- Matte finishes
- Lacquered finishes
- Textured finishes if time permits
- Realistic metallic gradients
- Direction-dependent reflections

The sunburst effect should respond dynamically to
lighting and viewing angle.

## Sapphire crystal

- Physically plausible transparency
- Fresnel reflections
- Subtle refraction
- Appropriate index of refraction
- Realistic specular highlights
- Optional subtle anti-reflective coating tint

Avoid making the crystal look like opaque plastic
or a mirror that obscures the dial.

## Rendering

Use appropriate techniques such as:

- High dynamic range environment lighting
- Environment reflections
- Area lights
- Softbox-style studio reflections
- Contact shadows
- Physically based materials
- Tone mapping
- Antialiasing
- Screen-space effects where beneficial
- Subtle ambient occlusion
- Selective bloom for luminous materials
- Custom shaders where beneficial

Prioritize visual realism over excessive effects.

## Lighting presets

Implement:

- Luxury photography studio
- Bright daylight
- Overcast daylight
- Warm indoor lighting
- Golden hour
- Dark studio
- Complete darkness

Allow the user to adjust:

- Environment intensity
- Light direction
- Environment rotation
- Exposure
- Background color

The watch should respond convincingly as the environment
or camera rotates.

# 8. PRIORITY THREE: CUSTOMIZATION

Allow real-time customization without refreshing the page.

Every implemented selection must visibly modify the
actual 3D watch.

## Case

- 36mm
- 39mm
- 40mm
- 41mm
- Stainless steel
- Yellow gold
- Rose gold
- Two-tone

## Bezel

- Fluted
- Smooth
- Dive bezel if time permits
- Independent material selection

## Dial

- White
- Black
- Champagne
- Silver
- Navy blue
- Ice blue
- Forest green
- Burgundy
- Cream
- Custom color picker
- Sunburst finish
- Matte finish
- Lacquered finish

## Hands

- Dauphine
- Baton
- Sword
- Mercedes-style
- Independent metal selection
- Independent luminous material selection

Allow separate customization of the second hand
when practical.

## Indices

- Applied baton
- Roman numerals
- Arabic numerals
- Independent material selection
- Independent luminous material selection

## Crystal

- Flat sapphire
- Double-domed sapphire
- Toggle date magnifier

## Bracelet

- Jubilee
- Oyster-style
- Leather
- Matching metal finishes
- Independent center-link material
- Independent outer-link material

## Dial branding

- Custom brand text
- Custom secondary text
- Adjustable text color
- Toggle branding visibility
- Custom logo upload if time permits

## Lume simulator

This is a particularly important feature.

Implement:

- Blue lume
- Green lume
- Yellow lume
- Vintage cream lume
- Independent hand and index lume
- Adjustable luminous intensity
- Daylight appearance
- Nighttime emission appearance
- Smooth transition into darkness
- Realistic subtle bloom
- Simulated lume decay if time permits

Distinguish the daylight color of luminous pigment
from its emitted color in darkness.

Allow users to experiment with combinations such as
yellow daytime indices with green nighttime emission.

Do not represent illustrative lume behavior as verified
real-world product performance.

# 9. PRIORITY FOUR: INTERACTION

Implement:

- Smooth orbit controls
- Touch rotation
- Zoom
- Macro inspection
- Automatic rotation toggle
- Reset camera
- Front camera preset
- Side camera preset
- Back camera preset
- Perspective camera preset
- Smooth animated transitions
- Functional real-time watch hands
- Sweeping seconds hand
- Adjustable displayed time
- Photography mode set to 10:10
- Fullscreen viewing
- High-resolution screenshot export
- Undo and redo
- Save and load custom builds
- Duplicate existing builds
- Rename builds
- Randomize design
- Reset configuration
- Export configuration as JSON
- Import configuration from JSON

Persist saved configurations across browser sessions.

When selecting a component, consider smoothly moving
the camera toward that component.

For example:

- Selecting hands moves toward the dial.
- Selecting bracelets moves toward an angled bracelet view.
- Selecting crystal moves toward a side profile.
- Selecting lume activates a darker environment.

Keep camera movements optional and reversible.

# 10. PRIORITY FIVE: ADVANCED FEATURES

After the core experience is visually excellent and
functionally reliable, implement as many of the following
as time reasonably allows.

## Animated exploded view

Create an interactive exploded view separating:

- Crystal
- Bezel
- Hands
- Dial
- Chapter ring
- Case
- Movement
- Rotor
- Caseback
- Bracelet

Include an adjustable explosion slider and smooth
assembly animation.

Keep component positions mechanically plausible.

## Mechanical movement

- Exhibition caseback
- Detailed mechanical movement
- Decorative movement plates
- Visible gears
- Rotating automatic rotor
- Balance wheel animation
- Engraving
- Mechanical winding interaction

Clearly distinguish illustrative movement geometry
from engineering-accurate movement models.

## Wrist simulator

Allow users to enter:

- Wrist circumference
- Approximate wrist width
- Case diameter
- Lug-to-lug length

Show a proportional visualization of how different
watch sizes would appear on the wrist.

Allow side-by-side size comparisons.

Label estimates appropriately.

## Watch comparison

Allow users to compare two saved configurations with
synchronized camera angles and lighting.

Highlight their component differences.

## Virtual watch collection

Create an attractive virtual 12-slot watch collection box.

Allow users to:

- Add saved designs
- Remove designs
- Rearrange watches
- Name watches
- Open a watch in the configurator
- View the entire collection

## Custom dial importer

Allow users to upload transparent PNG, SVG, or other
supported image formats for custom dial designs.

Provide positioning, rotation, scaling, and preview.

Apply the imported design to the actual 3D dial.

## Parts list and cost calculator

Create an editable bill of materials containing:

- Case
- Movement
- Dial
- Hands
- Crown
- Stem
- Crystal
- Bezel
- Bracelet
- Additional parts
- Shipping
- Taxes
- Total cost

Allow manual product URLs and prices.

## Component compatibility

Design a foundation for checking:

- Movement compatibility
- Dial diameter
- Case dimensions
- Hand mounting dimensions
- Date window position
- Crystal diameter
- Lug width
- Crown position
- Movement thickness

Only implement compatibility rules supported by reliable
technical specifications.

Never invent real vendor prices, product specifications,
or compatibility information.

Clearly distinguish verified information, estimates,
unknowns, and illustrative sample data.

# 11. DEFAULT WATCH DESIGN

Start with a beautiful 36mm mechanical dress watch.

Default configuration:

- Stainless steel case
- Fluted bezel
- Jubilee bracelet
- Champagne sunburst dial
- Applied gold baton indices
- Polished gold hands
- Warm vintage yellow luminous pigment
- Sapphire crystal
- Date window at 3 o'clock
- Original restrained dial branding
- Photography time set to 10:10

If I attach a watch concept image, use that image as
the primary visual reference for the default watch.

Study the image carefully and reproduce its proportions,
colors, materials, and design language as closely as
reasonably possible.

Include several additional curated presets showcasing
the configurator's capabilities.

Examples:

- Classic champagne dress watch
- Ice blue stainless steel watch
- Black and gold dress watch
- Forest green sunburst watch
- Vintage cream watch
- Minimalist silver watch

# 12. MANDATORY VISUAL QUALITY REVIEW

This section is critical.

Do not consider the application complete simply because
the code compiles or the controls work.

You must inspect the actual rendered application using
a browser and screenshots where available.

Perform a critical visual review after the initial
working implementation.

Compare the rendered output against real luxury watch
product photography when references are available.

Identify the ten most obvious issues that make the watch
look computer-generated, inexpensive, mechanically
incorrect, or visually unconvincing.

Rank these issues by visual impact.

Fix the highest-impact issues first.

Render the application again and assess whether the
changes actually improved the result.

Repeat this process while meaningful improvements remain
and time permits.

Pay particular attention to:

- Metal reflections
- Directional brushing
- Edge bevels
- Case proportions
- Lug geometry
- Bracelet articulation
- End-link fitment
- Individual bracelet links
- Dial depth
- Sunburst reflections
- Applied indices
- Hand geometry
- Hand alignment
- Central pinion
- Date window
- Typography
- Crystal reflections
- Bezel machining
- Crown detailing
- Contact shadows
- Lighting composition
- Luminous material behavior

Look for common 3D rendering problems:

- Floating components
- Intersecting geometry
- Z-fighting
- Incorrect normals
- Visible polygon edges
- Unrealistic proportions
- Excessive reflections
- Flat or uniform materials
- Plastic-looking metal
- Overexposed surfaces
- Unreadable dial text
- Excessive bloom
- Missing shadows
- Incorrect transparent object sorting
- Unnatural camera perspective

Inspect at minimum:

1. Front view
2. Three-quarter perspective view
3. Side profile
4. Back view
5. Macro dial view
6. Bracelet close-up
7. Bright lighting
8. Dark lighting
9. Lume mode
10. Multiple watch configurations
11. Desktop interface
12. Mobile interface

Use browser automation and screenshot analysis where
supported.

Do not falsely claim to have visually inspected anything
you could not actually render.

# 13. CONTINUOUS IMPROVEMENT LOOP

After the initial implementation, repeatedly execute
the following development cycle:

1. Check current time and remaining budget.
2. Inspect the running application.
3. Identify the highest-impact remaining weakness.
4. Determine its root cause.
5. Implement a targeted improvement.
6. Run relevant tests.
7. Capture updated screenshots.
8. Compare before and after.
9. Preserve improvements and revert regressions.
10. Reassess priorities.

Do not repeatedly make superficial changes.

Focus on changes that materially improve realism,
usability, correctness, or performance.

If the core watch is already excellent, proceed to
advanced functionality.

If the watch still looks unrealistic, prioritize
rendering and geometry before adding more features.

Continue this cycle until the application is excellent,
no meaningful improvements remain, or final delivery
time approaches.

# 14. ENGINEERING QUALITY

Create a maintainable architecture.

Separate concerns into modules for:

- Parametric dimensions
- Case geometry
- Bezel geometry
- Dial geometry
- Hand geometry
- Crystal geometry
- Bracelet geometry
- Movement geometry
- Materials
- Shaders
- Lighting
- Camera controls
- Configuration state
- Configuration persistence
- UI components
- Export functionality

Make it straightforward to add new components later.

Use:

- Type-safe configuration schemas
- Reusable geometry
- Shared materials where appropriate
- Resource cleanup
- Instancing where appropriate
- Consistent naming
- Clear component boundaries
- Sensible defaults
- Error handling
- Versioned saved configurations

Avoid unnecessary abstraction and overengineering.

# 15. PERFORMANCE

Optimize for smooth real-time interaction.

Target 60 FPS on a reasonably capable desktop GPU,
without claiming performance that has not been measured.

Consider:

- Geometry reuse
- Instanced meshes
- Memoization
- Adaptive pixel ratio
- Texture resolution management
- Efficient shader calculations
- Level of detail
- Resource disposal
- On-demand rendering when appropriate

Implement graphics quality presets if practical:

- Performance
- Balanced
- Ultra

Allow high-quality screenshot rendering independently
of real-time viewport quality.

Do not sacrifice essential visual quality simply to
increase frame rate.

# 16. TESTING AND VERIFICATION

Run and verify the application.

Perform:

- Dependency installation
- Development server startup
- Type checking
- Production build
- Relevant automated tests
- Browser console inspection
- Configuration switching tests
- Camera control tests
- Persistence tests
- Export and import tests
- Screenshot export tests
- Responsive layout tests
- Visual regression checks
- Performance checks where supported

Verify that implemented controls work.

Do not leave decorative buttons that do nothing.

Check that changing one component does not unexpectedly
break other components.

Test multiple combinations of:

- Case sizes
- Bezels
- Dial colors
- Hand styles
- Bracelet styles
- Crystal types
- Lighting environments

Fix discovered errors and regressions before delivery.

# 17. PROJECT MANAGEMENT

Initialize a local Git repository if one does not exist.

Create logical local commits at stable milestones.

Do not push or publish anything externally.

Maintain a concise PROGRESS.md containing:

- Completed milestones
- Current implementation status
- Important engineering decisions
- Known issues
- Remaining priorities
- Instructions to resume development

Update this at meaningful checkpoints so another Codex
session can continue if the current session is interrupted.

Do not spend excessive time maintaining documentation
during active implementation.

Never overwrite unrelated existing user files.

# 18. FINAL DELIVERABLES

Deliver:

- Fully functional local application
- Complete source code
- Working development server
- Production-ready build where possible
- README.md
- PROGRESS.md
- ROADMAP.md
- Asset attribution and licenses
- Screenshots of the completed application if supported
- Architecture overview
- Installation instructions
- Launch instructions
- Testing results
- Honest list of limitations
- Recommended next development steps

Keep the development server running at completion if
the environment supports it.

Provide the local URL so I can immediately open the
application.

In your final response, report:

- What was implemented
- What was actually tested
- What remains unfinished
- How to launch the application
- Where the project files are located
- Any important technical limitations

# 19. FINAL PRIORITY ORDER

When making trade-offs, follow this order:

1. Photorealistic watch geometry and materials.
2. Beautiful lighting and product presentation.
3. Functional real-time customization.
4. Smooth and intuitive interaction.
5. Reliable and maintainable implementation.
6. Visual inspection and refinement.
7. Performance optimization.
8. Advanced features.
9. Additional documentation.

Visual inspection is mandatory throughout development,
regardless of feature priority.

I would rather have five exceptionally realistic,
interchangeable components than fifty poorly implemented
ones.

The final application should make someone genuinely
excited to design and build their own watch.

You have permission to work independently, research,
implement, test, inspect, critique, and refine the
application without waiting for further instructions.

Check the current time, establish your implementation
strategy, and begin building immediately.