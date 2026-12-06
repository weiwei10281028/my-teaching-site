/* Project precomputed, closed hydrogen isosurfaces into a bounded Canvas 2D image.
   Shape data use canonical axes; equivalent orbitals share the same surface. */
const OrbitalLab = (() => {
    const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], axes=[X,Y,Z];
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const unit=v=>v.map(c=>c/Math.hypot(...v));
    const diagonal=(a,b,sign)=>unit(a.map((v,i)=>v+sign*b[i]));
    function model(n,symbol,sub,shape,basis=axes,planes=[],cone=null) {
        return {n,symbol,sub,shape,basis,planes,cone};
    }
    function cubic(sub,a,b,c) {
        const basis=[diagonal(b,c,1),diagonal(b,c,-1),a];
        return model(4,"f",sub,"xyz",basis,basis);
    }
    const xyDiagonal=[diagonal(X,Y,1),diagonal(X,Y,-1),Z];
    const catalog={
        s:model(1,"s","","s"),
        px:model(2,"p","x","p",[Y,Z,X],[X]), py:model(2,"p","y","p",[Z,X,Y],[Y]), pz:model(2,"p","z","p",axes,[Z]),
        dxy:model(3,"d","xy","d",axes,[X,Y]), dyz:model(3,"d","yz","d",[Y,Z,X],[Y,Z]), dxz:model(3,"d","xz","d",[X,Z,Y],[X,Z]),
        "dx2-y2":model(3,"d","x²−y²","d",xyDiagonal,xyDiagonal.slice(0,2)),
        dz2:model(3,"d","z²","dz",axes,[],[Z,1/Math.sqrt(3)]),
        fz3:model(4,"f","z³","f",axes,[Z],[Z,Math.sqrt(.6)]),
        fx3:model(4,"f","x³","f",[Y,Z,X],[X],[X,Math.sqrt(.6)]),
        fy3:model(4,"f","y³","f",[Z,X,Y],[Y],[Y,Math.sqrt(.6)]),
        fxyz:model(4,"f","xyz","xyz",axes,axes),
        f_z_x2y2:cubic("z(x²−y²)",Z,X,Y), f_x_z2y2:cubic("x(z²−y²)",X,Z,Y), f_y_z2x2:cubic("y(z²−x²)",Y,Z,X)
    };
    const forward=unit([5,-8,4.6]), right=unit(cross(Z,forward));
    const home=[...right,...cross(forward,right),...forward];
    const decoded=new Map();
    function words(encoded,Type) {
        return new Type(Uint8Array.from(atob(encoded), c=>c.charCodeAt(0)).buffer);
    }
    function phases(shape) {
        if (!decoded.has(shape)) decoded.set(shape,orbitalSurfaces[shape].map(([v,i])=>{
            const vertices=Float32Array.from(words(v,Int16Array),n=>n/32767);
            return {vertices,indices:words(i,Uint16Array),screen:new Float32Array(vertices.length/6*4)};
        }));
        return decoded.get(shape);
    }
    const rgba=(r,g,b)=>(255<<24)|(b<<16)|(g<<8)|r;
    function palette(rgb) {
        return Uint32Array.from({length:256},(_,i)=>{
            const light=.53+.53*i/255, shine=48*(i/255)**10;
            return rgba(...rgb.map(c=>Math.min(255,Math.round(c*light+shine))));
        });
    }
    const palettes=[palette([59,175,226]),palette([237,152,61])];
    const light=unit([-.52,.74,1]);
    function project(x,y,z,scale,cx,cy) {
        const k=scale/(1-.13*z);
        return [cx+x*k,cy-y*k,z/(1-.13*z),0];
    }
    function projectSolid(part,basis,matrix,scale,cx,cy) {
        // Transform the camera once per phase instead of rotating each vertex into world space first.
        const m=[];
        for(let row=0;row<3;row++){
            const axis=matrix.slice(row*3,row*3+3);
            for(const v of basis)m.push(dot(axis,v));
        }
        const {vertices,screen}=part;
        for(let i=0,j=0;i<vertices.length;i+=6,j+=4){
            const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
            const depth=m[6]*x+m[7]*y+m[8]*z, w=1/(1-.13*depth);
            screen[j]=cx+scale*w*(m[0]*x+m[1]*y+m[2]*z);
            screen[j+1]=cy-scale*w*(m[3]*x+m[4]*y+m[5]*z);
            screen[j+2]=depth*w;
            const nx=vertices[i+3],ny=vertices[i+4],nz=vertices[i+5];
            screen[j+3]=255*Math.max(0,light[0]*(m[0]*nx+m[1]*ny+m[2]*nz)+light[1]*(m[3]*nx+m[4]*ny+m[5]*nz)+light[2]*(m[6]*nx+m[7]*ny+m[8]*nz));
        }
    }
    // Pixel-center scan conversion. Shared edges belong to exactly one triangle.
    function triangle(buf,p,a,b,c,colors) {
        if(p[a+1]>p[b+1])[a,b]=[b,a];
        if(p[b+1]>p[c+1])[b,c]=[c,b];
        if(p[a+1]>p[b+1])[a,b]=[b,a];
        const height=p[c+1]-p[a+1];
        if(height<.0001)return;
        const slope=(p[c]-p[a])/height;
        const span=p[b]-p[a]-(p[b+1]-p[a+1])*slope;
        if(Math.abs(span)<.0001)return;
        const dzdy=(p[c+2]-p[a+2])/height, dsdy=(p[c+3]-p[a+3])/height;
        const dzdx=(p[b+2]-p[a+2]-(p[b+1]-p[a+1])*dzdy)/span;
        const dsdx=(p[b+3]-p[a+3]-(p[b+1]-p[a+1])*dsdy)/span;
        const {width,height:rows,depth,pixels}=buf;
        const first=Math.max(0,Math.ceil(p[a+1]-.5)), last=Math.min(rows,Math.ceil(p[c+1]-.5));
        for(let y=first;y<last;y++){
            const dy=y+.5-p[a+1],longX=p[a]+dy*slope;
            const upper=y+.5<p[b+1], from=upper?a:b, to=upper?b:c;
            const shortX=p[from]+(y+.5-p[from+1])*(p[to]-p[from])/(p[to+1]-p[from+1]);
            const left=Math.max(0,Math.ceil(Math.min(shortX,longX)-.5)),end=Math.min(width,Math.ceil(Math.max(shortX,longX)-.5));
            let z=p[a+2]+dy*dzdy+(left+.5-longX)*dzdx, s=p[a+3]+dy*dsdy+(left+.5-longX)*dsdx;
            for(let pixel=y*width+left,stop=y*width+end;pixel<stop;pixel++,z+=dzdx,s+=dsdx){
                if(z<=depth[pixel])continue;
                if(colors){depth[pixel]=z;pixels[pixel]=colors[Math.min(255,Math.max(0,s|0))];}
                else {
                    // A single translucent layer avoids dark seams at intersecting node faces.
                    if(buf.tinted[pixel])continue;
                    buf.tinted[pixel]=1;
                    const old=pixels[pixel];
                    pixels[pixel]=old ? rgba(((old&255)*.9+16)|0,(((old>>>8)&255)*.9+19)|0,(((old>>>16)&255)*.9+23)|0) : 0x20e7c8aa;
                }
            }
        }
    }
    function nodeRings(model) {
        const rings=[];
        function ring(axis,cosine) {
            const u=unit(cross(axis,Math.abs(axis[2])>.9?X:Z)),v=cross(axis,u);
            const rad=1.12*Math.sqrt(1-cosine*cosine);
            const points=Array.from({length:64},(_,i)=>{
                const a=i*Math.PI/32;
                return axis.map((n,k)=>1.12*cosine*n+rad*(Math.cos(a)*u[k]+Math.sin(a)*v[k]));
            });
            rings.push({points,cone:cosine!==0});
        }
        model.planes.forEach(axis=>ring(axis,0));
        if(model.cone){const [axis,c]=model.cone;ring(axis,c);ring(axis,-c);}
        return rings;
    }
    function line(buf,a,b,color){
        const dx=b[0]-a[0],dy=b[1]-a[1],steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
        for(let i=0;i<=steps;i++){
            const t=i/steps,x=Math.floor(a[0]+dx*t),y=Math.floor(a[1]+dy*t);
            if(x<0||x>=buf.width||y<0||y>=buf.height)continue;
            const idx=y*buf.width+x;
            if(a[2]+(b[2]-a[2])*t>=buf.depth[idx]-.001)buf.pixels[idx]=color;
        }
    }
    function createRenderer(canvas,thumbnail=false) {
        const ctx=canvas.getContext("2d",{willReadFrequently:true});
        if(!ctx)return null;

        const rings=new Map();
        let buf;
        return {render(key,camera){
            const model=catalog[key], {matrix,size,x,y,ratio,showNodes,showAxes,selectedAxis}=camera;
            const extent=Math.ceil(size*1.48+12);
            const left=thumbnail?0:Math.max(0,Math.floor(x-extent));
            const top=thumbnail?0:Math.max(0,Math.floor(y-extent));
            const width=thumbnail?canvas.width:Math.min(camera.width,Math.ceil(x+extent))-left;
            const height=thumbnail?canvas.height:Math.min(camera.height,Math.ceil(y+extent))-top;
            if(width<=0||height<=0){canvas.hidden=true;canvas.style.visibility="hidden";return;}
            canvas.hidden=false;canvas.style.visibility="visible";
            // Rasterize the visible crop at display scale. Zoom never magnifies a fixed-size model image.
            const density=thumbnail?1:Math.min(camera.moving?1.15:Math.max(1.5,ratio),Math.sqrt((camera.moving?540000:2500000)/(width*height)));
            const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
            if(!buf||buf.width!==w||buf.height!==h){
                canvas.width=w;canvas.height=h;
                const image=ctx.createImageData(w,h);
                buf={width:w,height:h,image,pixels:new Uint32Array(image.data.buffer),depth:new Float32Array(w*h),tinted:new Uint8Array(w*h)};
            }
            if(!thumbnail){
                canvas.style.width=width+"px";canvas.style.height=height+"px";
                canvas.style.transform="translate("+left+"px,"+top+"px)";
            }
            buf.pixels.fill(0);buf.depth.fill(-Infinity);buf.tinted.fill(0);
            const cx=(x-left)*density,cy=(y-top)*density,scale=size*density;
            const screen=v=>project(dot(matrix.slice(0,3),v),dot(matrix.slice(3,6),v),dot(matrix.slice(6,9),v),scale,cx,cy);
            phases(model.shape).forEach((part,phase)=>{
                projectSolid(part,model.basis,matrix,scale,cx,cy);
                const ids=part.indices;
                for(let j=0;j<ids.length;j+=3)triangle(buf,part.screen,ids[j]*4,ids[j+1]*4,ids[j+2]*4,palettes[phase]);
            });
            const origin=[cx,cy,0,0];
            if(!thumbnail && showNodes){
                if(!rings.has(key))rings.set(key,nodeRings(model));
                for(const ring of rings.get(key)){
                    const points=ring.points.map(screen);
                    for(let i=0;i<points.length;i++){
                        const a=points[i],b=points[(i+1)%points.length];
                        triangle(buf,[...origin,...a,...b],0,4,8,null);
                        line(buf,a,b,0xff82705c);
                        if(ring.cone && i%16===0)line(buf,origin,a,0xff695d50);
                    }
                }
            }
            if(!thumbnail && showAxes)axes.forEach((axis,i)=>line(buf,screen(axis.map(v=>-1.24*v)),screen(axis.map(v=>1.24*v)),[0xff736481,0xff7c9070,0xff9b805f][i]));
            ctx.putImageData(buf.image,0,0);
            if(thumbnail)return;
            ctx.setTransform(density,0,0,density,0,0);
            ctx.fillStyle="#e8f5ff";ctx.beginPath();ctx.arc(cx/density,cy/density,2,0,2*Math.PI);ctx.fill();
            ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="700 16px monospace";
            if(showAxes)axes.forEach((axis,i)=>{
                const p=screen(axis.map(v=>1.36*v)),px=p[0]/density,py=p[1]/density;
                if(Math.hypot(px-cx/density,py-cy/density)<19)return;
                ctx.beginPath();ctx.arc(px,py,13,0,2*Math.PI);ctx.fillStyle=selectedAxis==="XYZ"[i]?"#0d8eb4":"#102031";ctx.fill();
                ctx.lineWidth=1.5;ctx.strokeStyle=selectedAxis==="XYZ"[i]?"#a5efff":"#7795af";ctx.stroke();
                ctx.fillStyle=selectedAxis==="XYZ"[i]?"#ffffff":["#efb5a7","#a8dcc0","#b2d5ff"][i];ctx.fillText("XYZ"[i],px,py);
            });
        },hitAxis(key,camera,x,y){
            if(!camera)return null;
            const {matrix,size}=camera;
            const cx=camera.x,cy=camera.y;
            for(let i=0;i<3;i++){
                const axis=axes[i],v=axis.map(value=>1.36*value);
                const wx=dot(matrix.slice(0,3),v),wy=dot(matrix.slice(3,6),v),depth=dot(matrix.slice(6,9),v);
                const w=1/(1-.13*depth);
                const px=cx+size*w*wx,py=cy-size*w*wy;
                if(Math.hypot(x-px,y-py)<=20)return "XYZ"[i];
            }
            return null;
        }};
    }
    return {catalog,home,createRenderer};
})();
