"""Le vocabulaire des mises en scène du panel (voir panel.py)."""
ROUGE, BLEU, GRIS, VERT, JAUNE, NOIR, BLANC = 0xE84A4A, 0x3A6DF0, 0x9AA3AF, 0x2FA37A, 0xF2B233, 0x2E3440, 0xF4F6FA
CORAIL, ROSE, CIEL = 0xFF7A5A, 0xFF7A8A, 0x34AADC

def scene(env, camera, kmh=0, **k): return dict(env=env, camera=camera, kmh=kmh, **k)
def cadre(oeil, vise, fov=40, large=None, **k):
    """un plan fixe : oeil et vise en [S, x, hauteur] ; fov en hauteur ; large : l'angle qui doit tenir dans la largeur"""
    c = dict(oeil=oeil, vise=vise, fov=fov, **k)
    if large: c['large'] = large
    return c
def usager(type, S, x=1.75, **k): return dict(type=type, S=S, x=x, **k)
def auto(S, x=1.75, couleur=GRIS, **k): return dict(type='voiture', S=S, x=x, couleur=couleur, **k)
def plan(p, decor, **k): return dict(p=p, decor=decor, **k)
def cible(acteur=None, rayon=1.4, **k): return dict(type='cible', rayon=rayon, **({} if acteur is None else {'acteur': acteur}), **k)
def repere(texte, S=None, x=None, hauteur=1.4, **k):
    d = dict(type='repere', hauteur=hauteur, texte=texte, **k)
    if S is not None: d['S'] = S
    if x is not None: d['x'] = x
    return d
def fleche(points, couleur='vert', **k): return dict(type='fleche', points=points, couleur=couleur, **k)
def zone(long=4, large=2, couleur='rouge', **k): return dict(type='zone', long=long, large=large, couleur=couleur, **k)
def loupe(p=0, fin=None, **k):
    d = dict(p=p, **k)
    if fin is not None: d['fin'] = fin
    return d

ECRANS = []          # (cours, rang, titre attendu, champs à poser ; None : champ retiré)
def ecran(cours, rang, attendu, **champs): ECRANS.append((cours, rang, attendu, champs))

INSERES = []         # (cours, avant le rang d'origine, scène) : des écrans en plus ; « ajout » les reconnaît quand le script est rejoué
def insere(cours, rang, **scene): INSERES.append((cours, rang, dict(scene, ajout=True)))
def planche(vues, etapes=None, **k): return dict(type='planche', vues=vues, **({'etapes': etapes} if etapes else {}), **k)
