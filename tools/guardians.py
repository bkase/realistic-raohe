"""Build both temple lions from carved distance fields in metres.

Optional offline tool. Requires numpy, scipy, scikit-image and fast-simplification.
Produces three indexed levels per sculpture. No modelling tools run in the browser.
"""
from pathlib import Path
import struct
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import map_coordinates
from skimage.measure import marching_cubes
import fast_simplification as simplify

PITCH = .004
ORIGIN = np.array([-.5, -.06, -.50])
SIZE = (251, 351, 260)
TAU = 2 * np.pi


class Block:
    """Rounded unions of cut stone, with negative tools for carved channels."""

    def __init__(self):
        self.d = np.full(SIZE, .16, dtype=np.float32)

    def region(self, center, half, blend):
        pad = np.asarray(half) + abs(blend) + .024
        start = np.maximum(np.floor((center - pad - ORIGIN) / PITCH).astype(int), 0)
        end = np.minimum(np.ceil((center + pad - ORIGIN) / PITCH).astype(int), SIZE)
        part = self.d[tuple(map(slice, start, end))]
        grid = np.ix_(*(np.arange(a, b, dtype=np.float32) for a, b in zip(start, end)))
        return part, [v * PITCH + float(o - c) for o, c, v in zip(ORIGIN, center, grid)]

    @staticmethod
    def carve(part, tool, blend, cut):
        # Apply the same fillet to raised carving and intaglio.
        a = -part if cut else part
        edge = np.maximum(blend - np.abs(a - tool), 0)
        d = np.minimum(a, tool) - edge * edge * (.25 / blend)
        part[:] = -d if cut else d

    def mass(self, center, axes, blend=.018, power=2, angle=0, cut=False):
        c, s = np.cos(angle), np.sin(angle)
        rx, ry, rz = axes
        part, (x, y, z) = self.region(center, [rx*abs(c)+ry*abs(s), ry*abs(c)+rx*abs(s), rz], blend)
        u, v = (c*x + s*y)/rx, (c*y - s*x)/ry
        if power == 2:
            distance = np.sqrt(u*u + v*v + (z/rz)**2)
        else:
            distance = (np.abs(u)**power + np.abs(v)**power + np.abs(z/rz)**power)**(1/power)
        self.carve(part, (distance - 1) * min(axes), blend, cut)

    def line(self, points, radius, blend=.007, cut=False, steps=3):
        p = np.array(points)
        sizes = np.broadcast_to(radius, len(p))
        if steps > 1 and len(p) > 2:
            spline = CubicSpline(np.arange(len(p)), np.column_stack((p, sizes)))
            samples = spline(np.linspace(0, len(p)-1, (len(p)-1)*steps+1))
            p, sizes = samples[:, :3], samples[:, 3]
        for a, b, r, end in zip(p, p[1:], sizes, sizes[1:]):
            ab = b-a
            part, xyz = self.region((a+b)*.5, abs(ab)*.5+max(r, end), blend)
            delta = [x+float(h)*.5 for x, h in zip(xyz, ab)]
            t = np.clip(sum(x*float(h) for x, h in zip(delta, ab))/float(ab@ab), 0, 1)
            d = np.sqrt(sum((x-t*float(h))**2 for x, h in zip(delta, ab)))
            self.carve(part, d - float(r) - float(end-r)*t, blend, cut)

    def relief(self, points, radius, axis=2, side=1, offset=.0, cut=False, smooth=.004):
        """Follow the existing surface along a projected chisel path."""
        result = []
        for u, v in points:
            ij = np.array([u, v, 0.] if axis == 2 else [0., v, u])
            index = list(np.rint((ij-ORIGIN) / PITCH).astype(int))
            index[axis] = slice(None)
            samples = self.d[tuple(index)]
            hits = np.flatnonzero(samples < 0)
            if not len(hits):
                continue
            i = hits[-1] if side == 1 else hits[0]
            t = samples[i]/(samples[i]-samples[i+side])
            ij[axis] = ORIGIN[axis] + (i+side*t)*PITCH + offset*side
            result.append(ij)
        self.line(result, radius, smooth, cut, steps=1)

    def scroll(self, x, y, r, direction, axis=2, side=1, angle=.0):
        t = np.linspace(0, 1, 38)
        a = angle + t*TAU*1.39*direction
        size = r*(1-.88*t)
        pts = zip(x+size*np.cos(a), y+size*np.sin(a))
        self.relief(pts, min(.0075, r*.124), axis, side, .001, True, .003)

    def paws(self, x, y, z, scale=1):
        self.mass((x,y,z), (.086*scale,.074*scale,.093*scale), .022, 2.65)
        for i in range(-1, 2):
            self.mass((x+i*.052*scale,y-.013*scale,z+(.061-.012*abs(i))*scale),
                      (.034*scale,.046*scale,.063*scale), .009, 2.2)
            self.mass((x+i*.052*scale,y-.03*scale,z+(.105-.012*abs(i))*scale),
                      (.023*scale,.025*scale,.025*scale), .005)

    def body(self, male):
        s = 1 if male else -1
        # Rear haunches, arched spine, belly and slightly forward leaning breast.
        self.mass((0,.36,-.079), (.236,.338,.255), .037, 2.31)
        self.mass((-.012*s,.643,.008), (.255,.346,.247), .078)
        self.mass((0,.792,.054), (.243,.24,.225), .057)
        for d in [-1, 1]:
            self.mass((.218*d,.239,-.124), (.14,.206,.192), .047, 2.28, d*.21)
            self.line([(.278*d,.248,-.118),(.263*d,.116,-.108),(.252*d,.068,.065)],
                      [.085,.085,.058], .026)
            self.paws(.261*d,.066,.077,.84)
            self.scroll(-.118,.226,.104,d,0,d,.46)
            # Concentric grooves follow the contour of the haunch.
            for h in [.112,.132]:
                self.relief([(-.118+h*np.cos(t),.23+h*np.sin(t)) for t in np.linspace(-.3,2.63,26)],
                            .0055,0,d,cut=True)
        # Tucked, lobed tail with two relief channels on the back.
        self.line([(.175*s,.158,-.221),(.092*s,.125,-.337),(-.09*s,.233,-.307),
                   (-.102*s,.422,-.293),(.046*s,.48,-.298),(.054*s,.371,-.331)],
                  [.055,.068,.083,.068,.072,.048], .023)
        self.scroll(0,.402,.107,-s,2,-1,-2.09)
        for d in [-1, 1]:
            dx=d*.175
            self.mass((dx,.518,.106),(.117,.19,.115),.033,2.17,-d*.16)
            raised = d == -s
            height = (.251 if male else .238) if raised else .078
            toe = .248 if raised else .218
            self.line([(dx,.516,.113),(d*.191,.386,.193),(d*.183,height+.069,toe-.024),
                       (dx,height,toe)],[.095,.074,.061,.082],.021)
            self.paws(dx,height,toe)
            # Double incised anklets and the ridge behind the elbow.
            for j in range(2):
                h = height+.079+j*.017
                self.relief([(dx+u,h+.009*(u/.055)**2) for u in np.linspace(-.055,.055,12)],
                            .0056,cut=True)
            self.line([(d*.224,.458,.093),(d*.276,.543,.116),(d*.259,.627,.085)],
                      [.027,.036,.008],.014)
        if male:
            # Embroidered ball under the raised paw.
            self.mass((-.175,.126,.265),(.128,.131,.129),.014)
            for j in [-1, 1]:
                self.relief([(-.175+u,.123+.048*np.sin(21*u)*j) for u in np.linspace(-.12,.12,21)],
                            .0065,cut=True)
            self.scroll(-.175,.116,.044,1)
            self.line([(-.268,.198,.31),(-.314,.155,.29),(-.318,.037,.338),(-.357,.028,.35)],
                      [.023,.03,.021,.034], .012)
        else:
            # A crouching cub at the feet of the closed-mouth guardian.
            self.mass((.074,.097,.273),(.163,.083,.084),.014,2.38,.21)
            self.mass((-.046,.147,.324),(.106,.092,.089),.014,2.4)
            # A small version of the mother's chiselled muzzle and brows.
            # Undercut the eye sockets to keep them legible in silhouette.
            self.mass((-.05,.099,.396),(.071,.029,.034),.012)
            for d in [-1,1]:
                x=-.049+d*.045
                self.mass((x,.171,.408),(.037,.032,.032),.007,cut=True)
                self.mass((x,.17,.397),(.022,.021,.021),.005)
                self.mass((x,.199,.393),(.041,.014,.021),.007,2,d*.22)
                self.mass((-.046+d*.093,.204,.329),(.029,.033,.028),.006)
                self.mass((-.046+d*.098,.207,.356),(.016,.019,.02),.006,cut=True)
                self.mass((-.05+d*.025,.13,.406),(.033,.02,.032),.008)
                self.paws(-.063+d*.051,.029,.348,.45)
            self.mass((-.05,.15,.427),(.027,.016,.018),.006,2.25)
            self.line([(-.09,.113,.426),(-.05,.11,.421),(-.012,.113,.426)], .006,.004,cut=True)
            self.scroll(.145,.087,.049,-1)
            self.line([(.222,.107,.282),(.244,.038,.348),(.29,.021,.379)], [.042,.03,.029], .011)

        # Necklace with four incised ropes, a cord and a lotus bell.
        for height,rad in [(.671,.018),(.695,.009),(.71,.008),(.746,.013)]:
            self.relief([(x,height+.064*(x/.224)**2) for x in np.linspace(-.246,.246,36)],rad)
        self.mass((0,.605,.261),(.062,.067,.052),.012)
        self.mass((0,.655,.262),(.029,.043,.039),.012)
        self.line([(-.05,.58,.281),(0,.571,.301),(.05,.58,.281)],.011)
        self.mass((0,.579,.307),(.009,.029,.016),.004,cut=True)

    def head(self, male):
        # Broad head, low forehead and a short carved mane.
        self.mass((0,1.006,.093),(.295,.224,.256),.047,2.47)
        self.mass((0,.898,.107),(.252,.173,.216),.029,2.58)
        for side in [-1,1]:
            def stroke(points, *args, **kwargs):
                self.line([(side*x,y,z) for x,y,z in points], *args, **kwargs)
            self.mass((side*.281,1.025,.051),(.063,.082,.08),.019,2.26,side*-.33)
            self.mass((side*.3,1.033,.104),(.037,.049,.045),.007,cut=True)
            stroke([(.274,1.049,.107),(.298,1.067,.112),(.315,1.034,.112),(.305,1.006,.113)],
                   [.012,.011,.012,.009])
            for j in range(3):
                y=.896-.053*j
                stroke([(.27,y+.064,.084),(.276,y+.012,.061),(.25,y-.023,-.047)],
                       [.039,.034,.015],.015)
            # Sloping brows set over deeply recessed rounded eyes.
            self.mass((side*.101,1.052,.335),(.096,.071,.066),.014,2.31,side*.14,True)
            self.mass((side*.099,1.046,.314),(.072,.055,.052),.004,2.03,side*.12)
            stroke([(.009,1.087,.347),(.062,1.111,.337),(.149,1.131,.303),
                    (.211,1.127,.274),(.234,1.088,.253)],
                   [.018,.034,.041,.027,.009],.013)
            stroke([(.03,1.026,.338),(.087,.985,.333),(.165,1.009,.306),(.209,1.047,.288)],
                   [.013,.017,.019,.006],.007)
            self.mass((.168*side,.956,.274),(.087,.08,.075),.012,2.1,side*.22)
            self.scroll(.199*side,.97,.041,side,angle=.77)
            # The ridge is fluted rather than a completely smooth arc.
            for j in range(2):
                self.relief([(u*side,1.108+.039*np.sin(10*u-.58)+j*.015)
                             for u in np.linspace(.034,.212,25)],.00435,cut=True)
            self.relief([(u*side,1.025-.045*np.sin((u-.021)*17))
                         for u in np.linspace(.022,.188,20)],.0055,cut=True)
            self.scroll(.021,.926,.063,-side,0,side,.39)
            self.scroll(-.056,1.091,.068,side,0,side,.74)
        # Nose saddle, flared nostrils, upper lip and cheek furrows.
        self.mass((0,1.004,.339),(.056,.091,.045),.018)
        self.mass((0,.962,.369),(.074,.043,.055),.015,2.65)
        for d in [-1,1]:
            self.mass((d*.059,.963,.373),(.037,.031,.038),.012)
            self.mass((d*.048,.953,.412),(.024,.015,.025),.005,2.2,-d*.21,True)
            self.line([(0,.921,.373),(.072*d,.919,.374),(.126*d,.912,.341),(.189*d,.934,.306)],
                      [.031,.032,.037,.019],.011)
        if male:
            # Open throat with deep side apertures, lower lip and tongue.
            self.mass((0,.872,.32),(.203,.051,.135),.009,3.7,cut=True)
            for d in [-1,1]:
                self.mass((d*.166,.88,.292),(.049,.068,.121),.008,cut=True)
                self.line([(d*.111,.917,.356),(d*.106,.876,.345),(d*.091,.853,.343)],
                          [.018,.012,.004],.006)
            self.mass((0,.832,.316),(.116,.033,.059),.011,2.8)
            self.mass((0,.844,.342),(.005,.013,.051),.004,cut=True)
            self.line([(-.114,.911,.364),(0,.909,.385),(.114,.911,.364)],.009,.005)
            for i in range(-3,4):
                x=i*.023
                self.mass((x,.903,.37-x*x),(.011,.012,.013),.003,2.43)
            self.line([(-.134,.813,.312),(-.058,.818,.355),(0,.814,.364),(.058,.818,.355),
                       (.134,.813,.312)],.013,.006)
        else:
            self.mass((0,.869,.322),(.174,.063,.06),.02,2.7)
            line=[(x,.893-.012*(x/.192)**2+.009*np.sin(abs(x)*43),.378-.056*(x/.19)**2)
                  for x in np.linspace(-.19,.19,28)]
            self.line(line,.015,.006,True,1)
            self.relief([(x,.865-.02*(x/.164)**2) for x in np.linspace(-.159,.159,26)],
                        .0055,cut=True)
            for i in [-1,1]:
                self.relief([(i*(.02+.145*t),.918+.014*np.sin(6*t)) for t in np.linspace(0,1,22)],
                            .006,cut=True)
            for d in [-1,1]:
                self.line([(.158*d,.888,.328),(.198*d,.894,.307),(.222*d,.941,.303)],
                          [.013,.01,.005],.005,True)
        # Cloud spirals cut into the beard and along both temple ridges.
        for d in [-1,1]:
            self.scroll(.066*d,.782,.05,d,angle=-.94)
            self.scroll(.17*d,.818,.039,-d,angle=2.68)
            for j in range(3):
                u=.085*j+.036
                self.scroll(u*d,1.061,.047,d,2,-1,.09)
        self.relief([(0,t) for t in np.linspace(.749,.832,10)],.0065,cut=True)
        for k in range(2):
            self.relief([(u,.742+k*.019+.015*(u/.17)**2) for u in np.linspace(-.19,.19,43)],
                        .0056,cut=True)
        # The two masks lean toward the doorway at slightly different angles.
        self.male=male

    def finish(self):
        # Battered corners and tool marks below the scale of the ornaments.
        for i, plane in enumerate(self.d):
            y,z=np.ogrid[:plane.shape[0],:plane.shape[1]]
            plane+=.0011*np.sin(i*.37+y*.19)*np.sin(z*.49-y*.23)+.00067*np.cos(.91*y+.273*i-.817*z)
        v,f,_,_=marching_cubes(self.d,0,allow_degenerate=False,gradient_direction='ascent')
        return v.astype(np.float64)*PITCH+ORIGIN,f


def pack(out, block, mesh, triangles):
    v,f=simplify.simplify(*mesh,target_count=triangles,agg=5)
    f=f.astype(np.int32)
    # Use the original surface to shade even a heavily decimated silhouette.
    grid=(v-ORIGIN)/PITCH
    def sample(pos):
        return map_coordinates(block.d,pos.T,order=1,mode='nearest')
    normal=np.array([sample(grid+u)-sample(grid-u) for u in np.eye(3)*1.5]).T
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),.0001)
    cross=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    if (cross*normal[f[:,0]]).sum()<0:
        f=f[:,[0,2,1]]
    # Precompute hemispherical visibility in the grooves, under the chin
    # and between limbs. Runtime lighting remains free to change direction.
    occlusion=np.zeros(len(v))
    for i in range(32):
        t=i*2.39996323
        y=(i+.5)/16-1
        ray=np.array([np.sin(t)*np.sqrt(1-y*y),y,np.cos(t)*np.sqrt(1-y*y)])
        weight=np.maximum((normal*ray).sum(axis=1),0)
        shadow=np.zeros(len(v))
        for steps in [3,6,12,21,34]:
            d=sample(grid+steps*ray)
            shadow=np.maximum(shadow,np.clip(.5-d*140,0,1)*(1-steps*.019))
        occlusion+=weight*shadow/8
    shade=np.clip(1-occlusion*1.69,.13,1)*np.clip(.57+v[:,1]*9,.63,1)
    a=np.clip((v[:,1]-.69)/.21,0,1)
    angle=a*a*(3-2*a)*(.052 if block.male else -.105)
    ca,sa=np.cos(angle),np.sin(angle)
    def tilt(x,y):
        return x*ca-y*sa,y*ca+x*sa
    v[:,0],v[:,1]=tilt(v[:,0],v[:,1]-.705)
    v[:,1]+=.705
    normal[:,0],normal[:,1]=tilt(normal[:,0],normal[:,1])
    # Bed the paws in the same stone course. Avoid a gap under the feet.
    v[:,1]=np.maximum(-.009,v[:,1]-.009)
    assert len(v)<65536 and np.isfinite(v).all()
    # Little endian. Three signed shorts (0.05 mm), normal and visibility.
    records=np.empty(len(v),dtype=[('xyz','<i2',3),('normal','i1',3),('ao','u1')])
    records['xyz']=np.round(v*20000)
    records['normal']=np.round(normal*127)
    records['ao']=np.round(shade*255)
    out.write(struct.pack('<II',len(v),len(f)))
    out.write(records.tobytes())
    out.write(f.astype('<u2').tobytes())
    print(len(v),'vertices,',len(f),'triangles',flush=True)


if __name__=='__main__':
    path=Path(__file__).resolve().parents[1]/'public/architecture/guardians.bin'
    with path.open('wb') as out:
        for male in (False,True):
            block=Block()
            block.body(male)
            block.head(male)
            mesh=block.finish()
            for triangles in (42000,7500,1280):
                pack(out,block,mesh,triangles)
