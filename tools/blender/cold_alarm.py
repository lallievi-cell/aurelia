"""Cold-room alarm console. The screen, keypad and beacon lens are live parts."""
import math

from atelier_parts import badge, bake, bands, block


def build_alarm():
    # Enamel cabinet on a recessed toe kick. The game supplies the .14 plinth.
    block("Zoccolo", "ink", (1.475, .096, .879), (0, .188, 0))
    block("Mobile", "blue", (1.549, .413, .961), (0, .408, 0), .044)
    block("Guarnizione", "petrol", (1.567, .052, .977), (0, .587, 0))
    block("Ripiano", "frost", (1.610, .110, 1.040), (0, .655, 0), .031)
    block("Filetto", "aqua", (1.510, .022, .012), (0, .641, .521))
    for side in (-1, 1):
        for i in range(4):
            block("Feritoia", "ink", (.017, .194, .049),
                  (side * .774, .400, -.193 + i * .129))

    # Glacial rosette with chamfered ice crystals on the service hatch.
    block("Sportello", "teal", (.609, .306, .034), (-.401, .399, .490), .013)
    for i in range(6):
        angle = math.tau * i / 6
        c, s = math.cos(angle), math.sin(angle)
        facet = [(.017, 0), (.073, -.024), (.127, 0), (.073, .024)]
        badge("Cristallo", [(c*x - s*y, s*x + c*y) for x, y in facet],
              "white" if i % 2 else "mint", .012, -.401, .399, .511)
    block("Nucleo", "white", (.043, .043, .015), (-.401, .399, .514))
    for y in (.321, .475):
        block("Cassetto", "sea", (.728, .131, .036), (.303, y, .488), .013)
        block("Presa", "steel", (.249, .033, .031), (.303, y + .021, .518))
        block("Sigillo", "yellow", (.048, .052, .016), (.582, y, .511))

    # Display recess, back panel and clear work surface at y=.710.
    block("Scocca", "navy", (1.038, .601, .280), (-.205, 1.010, -.206), .043)
    block("Cornice", "aqua", (.953, .517, .026), (-.205, 1.015, -.060), .011)
    block("Vetro", "ink", (.915, .475, .018), (-.205, 1.015, -.047))
    block("Dorso", "petrol", (.891, .410, .029), (-.205, 1.011, -.351))
    for i in range(4):
        block("Aletta", "steel", (.496, .022, .015), (-.205, .910 + i * .066, -.370))

    # Signal column. The live lens spans y=1.168 to 1.336.
    mast = bands("Colonna", [
        (.161, .710, "ink"), (.161, .759, "petrol"), (.109, .811, "teal"),
        (.088, .811, "steel"), (.088, 1.097, "frost"), (.124, 1.113, "navy"),
        (.124, 1.148, "navy"), (.124, 1.168, "gold"),
    ], 10)
    mast.location = (.535, .242, 0)
    cap = bands("Calotta", [(.121, 1.336, "navy"), (.121, 1.352, "navy"),
                            (.096, 1.367, "frost")], 10)
    cap.location = mast.location

    # Two captive probes in a shared insulated cradle, separated by colour.
    block("Basetta", "petrol", (.433, .069, .287), (.519, .744, .225), .021)
    for x, colour in ((.419, "sky"), (.618, "gold")):
        probe = bands("Sonda", [
            (.085, .777, "ink"), (.085, .810, "ink"), (.065, .818, "steel"),
            (.065, .886, "white"), (.065, .932, colour), (.049, .950, colour),
        ], 8)
        probe.location = (x, -.225, 0)
    bake("coldAlarm")
